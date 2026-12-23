import React from 'react';
import './App.css';
import Navbar from './components/Navbar';
import { BrowserRouter as Router, Routes, Route, Outlet}
  from 'react-router-dom';
import Home from './pages/home';
import Discography from './pages/discography';
import Shows from './pages/shows';
import Merch from './pages/merch';
import TestEPKPage from './pages/testEpk';
import Presave from './pages/presave';

function SiteLayout() {
  return <><Navbar /><Outlet /></>;
}

function App() {
  return (
      <div className="App">
          <Router>

            <Routes>
              <Route element={<SiteLayout />}>
                <Route path='/' element={<Home />} />
                <Route path='/discography' element={<Discography/>} />
                <Route path='/shows' element={<Shows/>} />
                <Route path='/merch' element={<Merch/>} />
                <Route path='/epk' element={<TestEPKPage/>} />
                <Route path='*' element={null} />
              </Route>
              <Route path='/presave' element={<Presave />} />
              <Route path='/presave/:slug' element={<Presave />} />
            </Routes>
          </Router>
      </div>
  );
}

export default App;
