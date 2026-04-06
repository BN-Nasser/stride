import { loadEnv } from 'vite';
const env = loadEnv('production', '../../', 'VITE_');
console.log(env);
