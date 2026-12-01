/**
 * Standalone preview page: mounts the real panel component with a seeded
 * draft so the repository can show the actual user interface.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { TravelPanel, PANEL_CSS } from './entry.jsx';

const SEED_PROFILES = [
  { id: 'demo-a', name: '张先生', role: 'self', birth: '1994-03', age: '', energy: 'high', diet: '不吃辣', notes: '摄影爱好者' },
  { id: 'demo-b', name: '李女士', role: 'spouse', birth: '', age: '30', energy: 'normal', diet: '少吃辛辣', notes: '喜欢自然风光与古寺' },
];

const SEED_DRAFT = {
  range: ['2026-12-22 00:00:00', '2026-12-26 23:59:59'],
  from: '北京', to: '京都', budget: '8000 元/人',
  tripType: 'relaxed', mainPurpose: 'both',
  mustSee: '清水寺、伏见稻荷大社',
  mustEat: '汤豆腐、鳗鱼饭',
  travelerIds: ['demo-a', 'demo-b'],
  people: '',
};

window.localStorage.setItem('@local/travel-planner/profiles', JSON.stringify(SEED_PROFILES));
window.localStorage.setItem('@local/travel-planner/draft', JSON.stringify(SEED_DRAFT));

document.body.setAttribute('arco-theme', 'light');

const style = document.createElement('style');
style.setAttribute('data-plugin', '@local/travel-planner-panel');
style.textContent = PANEL_CSS;
document.head.appendChild(style);
const root = createRoot(document.getElementById('root'));
root.render(React.createElement(TravelPanel, {}));
