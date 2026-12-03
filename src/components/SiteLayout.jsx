import { Outlet, useLocation } from 'react-router';
import Header from './Header';
import Footer from './Footer';

export default function SiteLayout() {
  const { pathname } = useLocation();
  return <>
    <Header solid scrollEffect={pathname === '/loja'} />
    <div className="site-page-content"><Outlet /></div>
    <Footer />
  </>;
}
