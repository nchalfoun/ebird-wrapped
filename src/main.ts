import './styles/main.css';
import { mountWrappedApp } from './modules/10-story-player/storyPlayer';

const appRoot = document.querySelector<HTMLDivElement>('#app');
if (appRoot) {
  mountWrappedApp(appRoot);
}
