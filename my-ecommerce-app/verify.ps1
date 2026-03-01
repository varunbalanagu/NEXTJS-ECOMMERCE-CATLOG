$ErrorActionPreference = 'Stop'
Set-Location "c:\Users\Lenovo\Desktop\Nextjs ecommerce catalog\my-ecommerce-app"

function Add-Result($name, $ok, $detail) {
  [PSCustomObject]@{ Check = $name; Status = $(if($ok){'PASS'}else{'FAIL'}); Detail = $detail }
}

$results = @()

$ps = docker compose ps | Out-String
$results += Add-Result "Docker services running" ($ps -match 'my-ecommerce-app-app-1' -and $ps -match 'my-ecommerce-app-db-1') "compose services checked"

$sessionToken = [Guid]::NewGuid().ToString('N')
$sessionSql = @"
INSERT INTO ""Session"" (""id"",""sessionToken"",""userId"",""expires"")
SELECT md5(random()::text), '$sessionToken', id, NOW() + interval '7 days'
FROM ""User""
WHERE email='test.user@example.com'
LIMIT 1;
"@
docker compose exec -T db psql -U user -d ecommerce -c $sessionSql | Out-Null

$productRows = docker compose exec -T db psql -U user -d ecommerce -t -A -F '|' -c "SELECT id,name FROM \"Product\" ORDER BY \"createdAt\" ASC LIMIT 2;"
$productRows = $productRows | Where-Object { $_ -and $_.Trim() -ne '' }
$first = $productRows[0].Split('|')
$productId1 = $first[0]
$productName1 = $first[1]

$home = Invoke-WebRequest -UseBasicParsing "http://localhost:3000"
$results += Add-Result "Home route 200" ($home.StatusCode -eq 200) "status=$($home.StatusCode)"
$results += Add-Result "Home contains product data" ($home.Content -match [Regex]::Escape($productName1)) "contains seeded product name"
$results += Add-Result "Home testids" ($home.Content -match 'data-testid="search-input"' -and $home.Content -match 'data-testid="search-button"' -and $home.Content -match 'data-testid="pagination-next"' -and $home.Content -match 'data-testid="pagination-prev"') "search + pagination testids"

$search = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/?q=smartwatch"
$results += Add-Result "Search SSR works" ($search.StatusCode -eq 200 -and $search.Content -match 'Aurora Smartwatch') "query q=smartwatch"

$page1 = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/?page=1"
$page2 = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/?page=2"
$results += Add-Result "Pagination pages differ" ($page1.Content -ne $page2.Content) "page=1 vs page=2 html differs"
$results += Add-Result "Next page link present" ($page1.Content -match 'data-testid="pagination-next"' -and $page1.Content -match '/\?q=&amp;page=2|/\?q=&page=2') "next page href exists"

$detail = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/products/$productId1"
$results += Add-Result "Product detail 200" ($detail.StatusCode -eq 200) "valid id status"
$results += Add-Result "Detail testids" ($detail.Content -match 'data-testid="product-name"' -and $detail.Content -match 'data-testid="product-price"' -and $detail.Content -match 'data-testid="product-description"' -and $detail.Content -match 'data-testid="add-to-cart-button"') "detail page testids"

try {
  Invoke-WebRequest -UseBasicParsing "http://localhost:3000/products/not-a-real-id" -ErrorAction Stop | Out-Null
  $results += Add-Result "Invalid product returns 404" $false "unexpected success"
} catch {
  $code = [int]$_.Exception.Response.StatusCode.value__
  $results += Add-Result "Invalid product returns 404" ($code -eq 404) "status=$code"
}

try {
  Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -ErrorAction Stop | Out-Null
  $results += Add-Result "Unauth /api/cart blocked" $false "unexpected success"
} catch {
  $code = [int]$_.Exception.Response.StatusCode.value__
  $results += Add-Result "Unauth /api/cart blocked" ($code -eq 401 -or $code -eq 403) "status=$code"
}

$request = [System.Net.HttpWebRequest]::Create('http://localhost:3000/cart')
$request.AllowAutoRedirect = $false
try {
  $resp = [System.Net.HttpWebResponse]$request.GetResponse()
  $status = [int]$resp.StatusCode
  $loc = $resp.Headers['Location']
  $results += Add-Result "Unauth /cart redirects" ($status -eq 307 -or $status -eq 302) "status=$status location=$loc"
} catch [System.Net.WebException] {
  $resp = [System.Net.HttpWebResponse]$_.Exception.Response
  $status = [int]$resp.StatusCode
  $loc = $resp.Headers['Location']
  $results += Add-Result "Unauth /cart redirects" ($status -eq 307 -or $status -eq 302) "status=$status location=$loc"
}

$authHeaders = @{ Cookie = "next-auth.session-token=$sessionToken" }

$cartGet1 = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -Headers $authHeaders
$results += Add-Result "Auth GET /api/cart" ($cartGet1.StatusCode -eq 200) "status=$($cartGet1.StatusCode)"

try {
  Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -Method POST -Headers $authHeaders -ContentType "application/json" -Body '{"productId":123}' -ErrorAction Stop | Out-Null
  $results += Add-Result "POST /api/cart validation" $false "unexpected success"
} catch {
  $code = [int]$_.Exception.Response.StatusCode.value__
  $results += Add-Result "POST /api/cart validation" ($code -eq 400) "status=$code"
}

$addBody = @{ productId = $productId1; quantity = 1 } | ConvertTo-Json
$cartPost = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -Method POST -Headers $authHeaders -ContentType "application/json" -Body $addBody
$results += Add-Result "Auth POST /api/cart add" ($cartPost.StatusCode -eq 200 -and $cartPost.Content -match [Regex]::Escape($productId1)) "adds item"

$cartGet2 = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -Headers $authHeaders
$results += Add-Result "Auth GET includes item" ($cartGet2.Content -match [Regex]::Escape($productId1)) "item present"

$cartPageAuth = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/cart" -Headers $authHeaders
$results += Add-Result "Auth /cart 200" ($cartPageAuth.StatusCode -eq 200) "status=$($cartPageAuth.StatusCode)"
$results += Add-Result "Cart page testids" ($cartPageAuth.Content -match ('data-testid="cart-item-' + [Regex]::Escape($productId1) + '"') -and $cartPageAuth.Content -match ('data-testid="remove-item-button-' + [Regex]::Escape($productId1) + '"') -and $cartPageAuth.Content -match ('data-testid="quantity-input-' + [Regex]::Escape($productId1) + '"') -and $cartPageAuth.Content -match 'data-testid="cart-total"') "cart item/remove/quantity/total testids"

$deleteBody = @{ productId = $productId1 } | ConvertTo-Json
$cartDelete = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/cart" -Method DELETE -Headers $authHeaders -ContentType "application/json" -Body $deleteBody
$results += Add-Result "Auth DELETE /api/cart" ($cartDelete.StatusCode -eq 200 -and $cartDelete.Content -notmatch [Regex]::Escape($productId1)) "item removed"

$provider = Invoke-WebRequest -UseBasicParsing "http://localhost:3000/api/auth/providers"
$results += Add-Result "Auth providers endpoint" ($provider.StatusCode -eq 200 -and $provider.Content -match '"github"') "github provider present"

$results | Format-Table -AutoSize | Out-String -Width 240
