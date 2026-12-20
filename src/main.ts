import { createApp } from 'vue';
import App from './App.vue';
// Шрифты размещены локально (решение 17 в design.md): без запросов к сторонним серверам.
// Только кириллица и латиница.
import '@fontsource/inter/cyrillic-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/cyrillic-500.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/cyrillic-600.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/montserrat-alternates/cyrillic-500.css';
import '@fontsource/montserrat-alternates/latin-500.css';
import '@fontsource/montserrat-alternates/cyrillic-600.css';
import '@fontsource/montserrat-alternates/latin-600.css';
import './styles/main.scss';

createApp(App).mount('#app');
