import type { Metadata } from 'next';
import './globals.css';
import './data-input.css';
export const metadata: Metadata = { title: 'Semantic Audience Model | Stakeholder Overview', description: 'Interactive stakeholder dashboard for the Semantic Audience Model, scoring logic, attribute taxonomy and audience activation rules.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
