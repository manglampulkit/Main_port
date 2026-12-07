const h=(t,p={},...c)=>{const e=document.createElement(t);for(const[k,v] of Object.entries(p)){if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...c);return e};
const icon=(n)=>h('svg',{viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round'},h('path',{d:n}));
const projects=[
{name:'Desktop Automation AI Agent',year:'AI & Automation',stack:['Python','PyQt6','PyAutoGUI','OpenRouter'],body:'An AI-powered desktop assistant that captures and analyzes screenshots, understands tasks, and automates common computer interactions through a modular tool architecture.',points:['Built 5+ desktop automation workflows','Added vision-based screenshot analysis','Designed logging, cancellation, settings, and error handling']},
{name:'AI Maths & Travel Assistant',year:'Conversational AI',stack:['Python','OpenAI'],body:'A conversational assistant with distinct flows for step-by-step mathematics and personalized travel planning, supported by structured prompts and multi-turn context.',points:['Built two focused conversation flows','Maintained context across multi-turn exchanges','Used structured prompting for clearer responses']},
{name:'Airline Reservation System',year:'Backend API',stack:['Django REST Framework','REST APIs','SQL'],body:'A complete reservation backend covering authentication, flight discovery, seat availability, passenger details, and ticket booking through focused REST endpoints.',points:['Implemented 6–7 REST API endpoints','Connected search, seat and booking workflows','Managed passenger and ticket data']}
];
const experience=[
{period:'Jul — Oct 2026',company:'Rajora AI',role:'AI Developer',body:'Worked on a desktop and browser automation agent, MCP communication, and a tool registry for discovery, validation, categorization, and execution.'},
{period:'Apr — Jun 2026',company:'Khizex Technologies',role:'Backend Developer',body:'Maintained and enhanced backend modules, engineered deliverables and services, and collaborated with senior engineering leadership to improve application quality.'}
];
const skills={Languages:['Python','C','SQL'],Backend:['Django','Django REST Framework','REST APIs','PostgreSQL'],AI:['Artificial Intelligence','Generative AI','AI Agents','Machine Learning','OpenAI API','MCP','AI Automation'],Tools:['Git','GitHub','GitHub Copilot','Postman','PyAutoGUI']};

const nav=h('nav',{class:'nav','aria-label':'Primary'},h('a',{href:'#work'},'Work'),h('a',{href:'#experience'},'Experience'),h('a',{href:'#about'},'About'),h('a',{class:'nav-contact',href:'mailto:pulkitmanglam@gmail.com'},'Get in touch ↗'));
const header=h('header',{class:'topbar'},h('a',{class:'wordmark',href:'#top','aria-label':'Pulkit Manglam — top'},'PM'),nav,h('button',{class:'menu','aria-label':'Open menu','aria-expanded':'false'},'Menu')); 

const hero=h('section',{class:'hero',id:'top'},h('div',{class:'hero-copy'},h('p',{class:'eyebrow'},h('span',{class:'status-dot'}),'Available for opportunities'),h('h1',{},'Building useful software,',h('em',{},'with a little AI.')),h('p',{class:'intro'},'I’m Pulkit Manglam — a Software & AI Developer working across Python, Django, REST APIs, conversational AI, and automation.'),h('div',{class:'hero-actions'},h('a',{class:'button primary',href:'#work'},'View selected work'),h('a',{class:'text-link',href:'https://github.com/manglampulkit',target:'_blank',rel:'noopener'},'GitHub ↗'))),h('aside',{class:'hero-index','aria-label':'Profile summary'},h('p',{},'01 / Profile'),h('dl',{},h('div',{},h('dt',{},'Focus'),h('dd',{},'AI systems & backend')),h('div',{},h('dt',{},'Based'),h('dd',{},'India')),h('div',{},h('dt',{},'Education'),h('dd',{},'B.S. Tech · 7.91')))));

const projectItems = projects.map((p, i) => {
  const points = p.points.map((x) => h('li', {}, x));
  const tags = p.stack.map((s) => h('span', {}, s));
  const mark = i === 0 ? '⌁' : i === 1 ? '÷' : '✦';
  return h('article', { class: 'project' },
    h('div', { class: 'project-no' }, String(i + 1).padStart(2, '0')),
    h('div', { class: 'project-main' },
      h('p', { class: 'project-year' }, p.year),
      h('h3', {}, p.name),
      h('p', { class: 'project-body' }, p.body),
      h('ul', { class: 'project-points' }, ...points)),
    h('div', { class: 'project-side' },
      h('div', { class: 'tags' }, ...tags),
      h('div', { class: 'project-mark', 'aria-hidden': 'true' }, mark)));
});
const work=h('section',{class:'section',id:'work'},h('div',{class:'section-head'},h('p',{class:'kicker'},'Selected work'),h('h2',{},'Three projects,',h('em',{},'built end to end.'))),h('div',{class:'project-list'},...projectItems));

const experienceEl=h('section',{class:'section experience',id:'experience'},h('div',{class:'section-head'},h('p',{class:'kicker'},'Experience'),h('h2',{},'Where I’ve',h('em',{},'worked.'))),h('div',{class:'timeline'},...experience.map(x=>h('article',{class:'job'},h('p',{class:'job-period'},x.period),h('div',{},h('h3',{},x.company),h('p',{class:'job-role'},x.role)),h('p',{class:'job-body'},x.body)))));

const about=h('section',{class:'section about',id:'about'},h('div',{class:'section-head'},h('p',{class:'kicker'},'About'),h('h2',{},'A practical foundation',h('em',{},'for building.'))),h('div',{class:'about-grid'},h('p',{class:'about-lead'},'I’m a Computer Science undergraduate with hands-on experience in Python, Django, REST APIs, generative AI, and AI agents.'),h('div',{class:'skill-grid'},...Object.entries(skills).map(([group,list])=>h('div',{class:'skill-group'},h('h3',{},group),h('p',{},list.join(' · ')))))));

const certs=h('section',{class:'section certifications'},h('p',{class:'kicker'},'Learning'),h('div',{class:'cert-list'},h('article',{},h('span',{},'01'),h('p',{},'Generative AI Industry Work'),h('small',{},'Transorg Analytics')),h('article',{},h('span',{},'02'),h('p',{},'Cyber Security Industry Training'),h('small',{},'CyberDojo')),h('article',{},h('span',{},'03'),h('p',{},'AI into Action Certification'),h('small',{},'SkillUp'))));

const footer=h('footer',{class:'footer'},h('div',{},h('p',{class:'kicker'},'Have a project or role in mind?'),h('h2',{},'Let’s talk.',h('em',{},'↗'))),h('div',{class:'footer-links'},h('a',{href:'mailto:pulkitmanglam@gmail.com'},'pulkitmanglam@gmail.com'),h('a',{href:'tel:+919870654514'},'+91 98706 54514'),h('a',{href:'https://www.linkedin.com/in/pulkit-manglam-1803p/',target:'_blank',rel:'noopener'},'LinkedIn'),h('a',{href:'https://github.com/manglampulkit',target:'_blank',rel:'noopener'},'GitHub')),h('p',{class:'copyright'},'© 2026 Pulkit Manglam'));

const main=h('main',{},hero,work,experienceEl,about,certs,footer);
document.body.replaceChildren(header,main);
document.body.style.visibility='visible';
const menu=document.querySelector('.menu'),topbar=document.querySelector('.topbar');
menu.addEventListener('click',()=>{const open=topbar.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>topbar.classList.remove('open')));
const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('revealed')}),{threshold:.12});document.querySelectorAll('.section,.hero').forEach(el=>observer.observe(el));
