import { campusMetadata } from '@/site-metadata';

export const metadata = campusMetadata('model');

export default function ModelLayout({ children }: { children: React.ReactNode }) {
  return children;
}
