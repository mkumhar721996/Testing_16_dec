import { useAuth0 } from '@auth0/auth0-react';

interface Props {
  onOpenSettings: () => void;
}

export function SignedInScreen({ onOpenSettings }: Props) {
  const { user, logout } = useAuth0();

  return (
    <div className="auth card stack">
      <h1>You are signed in</h1>
      <div className="note success" role="status">
        <span className="badge">Signed in</span> Welcome back{user?.name ? `, ${user.name}` : ''}.
      </div>
      <button className="btn btn-primary" onClick={onOpenSettings}>
        Open account settings
      </button>
      <button
        className="btn btn-ghost"
        onClick={() => void logout({ logoutParams: { returnTo: window.location.origin } })}
      >
        Sign out
      </button>
    </div>
  );
}
