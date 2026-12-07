import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import App from './pages/App.jsx'
import Cadastro from './pages/Cadastro.jsx'
import Login from './pages/Login.jsx'
import Admin from './pages/Admin.jsx';
import Account from './pages/Account.jsx';
import Profile from './pages/Profile.jsx';
import Jogo from './pages/Jogo.jsx'
import NotFound from './pages/NotFound.jsx';
import Shop from './pages/Shop.jsx';
import SiteLayout from './components/SiteLayout.jsx';
import Community, { CommunityDiscussion } from './pages/Community.jsx';
import CommunityGroups, { CommunityInvite } from './pages/CommunityGroups.jsx';
import PapoLivre, { GroupChat } from './pages/CommunityChat.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <AuthProvider>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path='/jogo' element={<Jogo/>}></Route>
      <Route element={<SiteLayout />}>
      <Route path="/loja" element={<Shop />} />
      <Route path="/comunidade" element={<Community />} />
      <Route path="/comunidade/grupos" element={<CommunityGroups />} />
      <Route path="/comunidade/papo" element={<PapoLivre />} />
      <Route path="/comunidade/grupos/:groupId" element={<GroupChat />} />
      <Route path="/comunidade/convite/:code" element={<CommunityInvite />} />
      <Route path="/comunidade/:id" element={<CommunityDiscussion />} />
      <Route path='/cadastro' element={<Cadastro/>}></Route>
      <Route path='/login' element={<Login/>}></Route>
      <Route path="/admin" element={<Admin />} />
      <Route path="/perfil" element={<Profile />} />
      <Route path="/recuperar-senha" element={<Account recovery />} />
      <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
