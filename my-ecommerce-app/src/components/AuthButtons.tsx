import { signIn, signOut, useSession } from "next-auth/react";

export default function AuthButtons() {
  const { data: session } = useSession();

  if (!session?.user) {
    return (
      <button
        data-testid="signin-button"
        className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        onClick={() => signIn("github")}
        type="button"
      >
        Sign In
      </button>
    );
  }

  return (
    <button
      data-testid="signout-button"
      className="rounded-md border px-4 py-2 text-sm font-medium"
      onClick={() => signOut()}
      type="button"
    >
      Sign Out
    </button>
  );
}
