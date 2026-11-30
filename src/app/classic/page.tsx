import './classic.css';
import CampusExplorer from '@/components/CampusExplorer';
import { campusMetadata } from '@/site-metadata';

export const metadata = campusMetadata('classic');

export default function Page() {
  return <CampusExplorer />;
}
