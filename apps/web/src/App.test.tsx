import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders the heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument();
  });

  it('asks to sign in when Availability is opened without a session', () => {
    render(<App session={undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Availability' }));
    expect(screen.getByText('Sign in to open availability.')).toBeInTheDocument();
  });
});
