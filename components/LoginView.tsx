'use client';

import type { FormEvent } from 'react';

interface LoginViewProps {
  username: string;
  password: string;
  authError: string;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function LoginView({
  username,
  password,
  authError,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
}: LoginViewProps) {
  return (
    <main className="authShell">
      <div className="authCard">
        <div className="authBadge">Restricted access</div>
        <h1>Sign in</h1>
        <p>Enter your credentials to continue to the dashboard.</p>
        <form onSubmit={onSubmit} className="authForm">
          <label>
            <span>Username</span>
            <input
              aria-label="Username"
              type="text"
              value={username}
              onChange={(e) => onUsernameChange(e.target.value)}
              placeholder="Enter your username"
            />
          </label>
          <label>
            <span>Password</span>
            <input
              aria-label="Password"
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Enter your password"
            />
          </label>
          {authError && <div className="authError">{authError}</div>}
          <button type="submit" className="authButton">
            Access dashboard
          </button>
        </form>
      </div>
    </main>
  );
}
