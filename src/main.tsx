import Konva from 'konva';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// На экранах с высокой плотностью Konva рисует холст в 2-3 раза больше пикселей;
// для карты хватает 1.5x, а нагрузка на процессор падает кратно.
// На экспорт не влияет — там pixelRatio задаётся явно.
Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
