import ExpShell from '@/components/Expnews/Shell';
import { MenuToggle } from '@/components/Expnews/ExpFrame';
import HeaderOld from '@/components/Layout/HeaderOld';
import HomeWpFrame from './HomeWpFrame';

export const metadata = {
  title: 'Home wp',
  description: 'Jornal EntreCAMPOS',
};

export default function HomeWp() {
  return (
    <ExpShell bare>
      <HeaderOld menu={<MenuToggle />} />
      <HomeWpFrame />
    </ExpShell>
  );
}
