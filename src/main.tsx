import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { domAnimation, LazyMotion } from 'motion/react';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource/jetbrains-mono/latin-400.css';
import './styles/site.css';
import './styles/interaction.css';
import { Home } from './pages/Home';

createRoot(document.getElementById('root')!).render(<StrictMode><LazyMotion features={domAnimation}><Home/></LazyMotion></StrictMode>);
