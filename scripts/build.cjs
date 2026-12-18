const fs = require('fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {marked} = require('marked');
const src=fs.readFileSync(path.join(root, 'docs/knowledge-base.md'),'utf8');
marked.setOptions({gfm:true,breaks:false});
const raw=src.split(/<a id="(\d+)"><\/a>/);
const intro=raw[0];
const about=intro.slice(intro.indexOf('### Как читать справочник'));
const description=intro.split('\n\n')[2];
const data=[
[1,'Управление пультом','Пульт, кнопки, режимы, собственные бинды','Управление'],
[2,'Unitree Explore','Приложение, штатные функции и настройки','Управление'],
[3,'Голосовое управление','ASR, аудио, команды и LLM','Управление'],
[4,'Лидар','Облако точек, ROS2, визуализация','Восприятие'],
[5,'Камеры','RGB, глубина, компьютерное зрение','Восприятие'],
[6,'Подключение и программы','Ethernet, SSH, SDK, DDS и деплой','Разработка'],
[7,'Управление движениями','Штатные действия, arm SDK, локомоция','Разработка'],
[8,'Создание движений','Редакторы поз, запись и телеуправление','Разработка'],
[9,'Автономная навигация','SLAM, карты, локализация и Nav2','Применение'],
[10,'Работа с предметами','IK, Pick & Place, захваты','Применение'],
[11,'ИИ и сценарии','Голосовые агенты, навыки, Flow','Применение'],
[12,'Диагностика и безопасность','Телеметрия, симуляция, допуск к движению','Разработка'],
[13,'Кисти BrainCo Revo 2','Жесты, пальцы, осязание и адаптивный захват','Применение'],
[14,'Каталог решений','Готовые приложения, SDK и репозитории','Справочник'],
[15,'Паспорт и журнал','Конфигурация нашего G1 и статус проверок','Справочник'],
[16,'Голос и речь','Практическая задача №1: звук, ASR и русский голос','Практические задачи']
];
const bodyRaw=Object.fromEntries(Array.from({length:data.length},(_,i)=>[Number(raw[2*i+1]),raw[2*i+2].trim()]));
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let catalogCount=bodyRaw[14].split('### Что смотреть сначала')[0].split('\n').filter(l=>l.startsWith('| [')).length;
const links=new Set((src.match(/https?:\/\/[^\s)\]>]+/g)||[])).size;
const getSectionBody=(id)=> {
  const block=bodyRaw[id], firstNewline=block.indexOf('\n');
  return block.slice(firstNewline+1).trim();
};
const groups=['Практические задачи','Управление','Восприятие','Разработка','Применение','Справочник'];
const nav=groups.map(g=>'<div class="nav-group"><div class="nav-label">'+g+'</div>'+data.filter(x=>x[3]===g).map(([id,title])=>'<a class="nav-link" data-nav="'+id+'" href="#'+id+'"><span class="nav-num">'+String(id).padStart(2,'0')+'</span><span>'+esc(title)+'</span></a>').join('')+'</div>').join('');
const homeCards=data.filter(x=>x[0]<=13).map(([id,title,sub,group])=>'<a class="chapter-card" href="#'+id+'"><div class="card-top"><span class="number">'+String(id).padStart(2,'0')+'</span><span class="card-arrow" aria-hidden="true">↗</span></div><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p><span class="group">'+esc(group)+'</span></a>').join('');
const sections=data.map(([id,title,sub,group])=>{
  const originalTitle=bodyRaw[id].split('\n')[0].replace(/^##\s*/, '').replace(/^\d+\.\s*/,'');
  const extra=id===14?'<div class="catalog-filter"><label for="catalogSearch">Поиск по каталогу</label><div class="filter-field"><span aria-hidden="true">⌕</span><input id="catalogSearch" type="search" placeholder="Например: камера, SLAM, GUI"><span id="catalogCount" aria-live="polite">'+catalogCount+' решений</span></div></div>':'';
  return '<section class="view chapter-view" id="view-'+id+'" data-view="'+id+'" hidden><span class="anchor-target" id="'+id+'"></span><div class="chapter-heading"><div class="eyebrow">'+esc(group)+' <span class="eyebrow-sep">/</span> Глава '+String(id).padStart(2,'0')+'</div><h1>'+esc(originalTitle)+'</h1><p>'+esc(sub)+'</p></div><div class="article-grid"><article class="prose" data-article="'+id+'">'+extra+marked.parse(getSectionBody(id))+'<div class="chapter-end"><span class="muted">База знаний · v0.4</span><div class="chapter-actions"><button type="button" class="mark-read" data-read="'+id+'">Отметить прочитанным</button></div></div><div class="chapter-pagination">'+(id>1?'<a href="#'+(id-1)+'"><span>← Предыдущая</span><strong>'+esc(data[id-2][1])+'</strong></a>':'<a href="#home"><span>← К началу</span><strong>Обзор</strong></a>')+(id<data.length?'<a class="next" href="#'+(id+1)+'"><span>Следующая →</span><strong>'+esc(data[id][1])+'</strong></a>':'<a class="next" href="#home"><span>На главную →</span><strong>Обзор</strong></a>')+'</div></article><aside class="article-toc" aria-label="Содержание главы"><div class="toc-sticky"><div class="toc-title">В этой главе</div><nav data-toc="'+id+'"></nav><div class="toc-note">Исследовательская версия. Совместимость с физическим G1 требует проверки.</div></div></aside></div></section>';
}).join('');
const html=String.raw`<!doctype html>
<html lang="ru" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="description" content="Практическая база знаний Unitree G1 EDU: управление, разработка, сенсоры, навигация, готовые решения.">
<title>G1 / База знаний</title>
<style>
:root{--bg:#0e1116;--sidebar:#13171e;--panel:#181d25;--panel2:#1d242f;--line:#2b3441;--line2:#3a4655;--text:#e9edf3;--muted:#a3afbf;--faint:#7d8b9b;--accent:#77b7ff;--accentbg:#1c314b;--success:#80d2b4;--warn:#edc580;--warnbg:#30291e;--code:#0a0e14;--shadow:0 12px 40px #0005;--side:260px;--radius:14px;--font:Inter,Segoe UI,Arial,sans-serif}
html[data-theme=light]{--bg:#f4f6f9;--sidebar:#fff;--panel:#fff;--panel2:#e9eef5;--line:#dbe2ec;--line2:#bfcbd9;--text:#142033;--muted:#45566b;--faint:#5f7085;--accent:#135eab;--accentbg:#e3efff;--success:#14795c;--warn:#8b5813;--warnbg:#fff0d7;--code:#e8edf4;--shadow:0 12px 40px #2635491c}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:94px}
body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font);font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased}
button,input{font:inherit}
button,a,input{-webkit-tap-highlight-color:transparent}
button{color:inherit;cursor:pointer}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
[hidden]{display:none!important}
.skip{position:fixed;left:16px;top:-100px;z-index:100;background:var(--panel);padding:10px 18px;border:1px solid var(--accent);border-radius:8px}
.skip:focus{top:12px}
.sidebar{width:var(--side);position:fixed;inset:0 auto 0 0;background:var(--sidebar);border-right:1px solid var(--line);display:flex;flex-direction:column;z-index:20}
.brand{height:89px;display:flex;align-items:center;padding:0 20px;gap:12px;color:var(--text);flex-shrink:0;border-bottom:1px solid var(--line)}
.brand:hover{text-decoration:none}
.brand-mark{height:41px;width:41px;display:grid;place-items:center;background:var(--accent);color:#0a1726;font-weight:900;letter-spacing:-.08em;font-size:21px;border-radius:10px;box-shadow:0 0 24px #77b7ff20}
.brand-text{line-height:1.3}
.brand-text strong{font-size:16px;font-weight:800;letter-spacing:-.03em}
.brand-text small{display:block;color:var(--muted);font-size:11px;margin-top:3px}
.side-scroll{padding:18px 12px 14px;overflow:auto;scrollbar-width:thin;flex:1}
.nav-group{margin:19px 0 0}
.nav-label{color:var(--faint);font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;margin:0 11px 6px}
.nav-link{padding:9px 10px;display:flex;align-items:center;gap:9px;border-radius:7px;line-height:1.35;color:var(--muted);font-size:13px;border:1px solid transparent;transition:background .15s,color .15s}
.nav-link:hover{background:var(--panel2);color:var(--text);text-decoration:none}
.nav-link.active{background:var(--accentbg);border-color:color-mix(in srgb,var(--accent) 23%,transparent);color:var(--accent);font-weight:650}
.nav-num{font:11px ui-monospace,SFMono-Regular,Consolas,monospace;min-width:19px;color:var(--faint);font-variant-numeric:tabular-nums}
.nav-link.active .nav-num{color:var(--accent)}
.nav-link.read .nav-num::after{content:"✓";font-size:10px;color:var(--success);margin-left:3px}
.home-link{font-weight:700;font-size:14px}
.home-icon{display:inline-grid;width:19px;font-size:16px;text-align:center}
.side-bottom{padding:16px 21px;border-top:1px solid var(--line);background:var(--sidebar);flex-shrink:0}
.progress-line{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);gap:10px}
.progress-line strong{color:var(--text);font-variant-numeric:tabular-nums}
.progress-track{margin-top:9px;height:4px;border-radius:4px;background:var(--line);overflow:hidden}
.progress-fill{width:0;height:100%;background:var(--accent);transition:width .25s ease}
.side-bottom p{font-size:11px;margin:9px 0 0;color:var(--faint)}
.shell{margin-left:var(--side)}
.topbar{height:74px;position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 38px;border-bottom:1px solid var(--line);background:var(--bg)}
.breadcrumb{display:flex;align-items:center;min-width:0;gap:9px;color:var(--muted);font-size:12px}
.breadcrumb a{color:var(--muted);white-space:nowrap}
.breadcrumb strong{color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}
.controls{display:flex;align-items:center;gap:10px}
.search-trigger{display:flex;align-items:center;gap:10px;width:246px;justify-content:flex-start;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 12px;color:var(--muted);font-size:13px}
.search-trigger:hover,.icon-button:hover{border-color:var(--accent);color:var(--text)}
.search-icon{font-size:20px;line-height:1;font-family:Arial,sans-serif}
.search-trigger kbd{margin-left:auto}
kbd{font:11px ui-monospace,Consolas,monospace;border:1px solid var(--line2);border-radius:4px;padding:2px 6px;color:var(--muted)}
.icon-button{border:1px solid var(--line);background:var(--panel);border-radius:8px;display:grid;place-items:center;width:39px;height:39px;font-size:19px}
.mobile-menu{display:none}
main{max-width:1450px;margin:0 auto;padding:40px 42px 64px}
.hero{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(270px,.68fr);gap:30px;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:36px 36px 30px;position:relative;overflow:hidden}
.hero:after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 2% 0%,color-mix(in srgb,var(--accent) 9%,transparent),transparent 62%);}
.hero-main,.hero-profile{position:relative;z-index:1}
.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:.12em;font-weight:800;color:var(--accent);display:flex;align-items:center;gap:8px}
.eyebrow-sep{color:var(--faint)}
.hero h1{font-size:clamp(35px,4vw,55px);line-height:1.04;letter-spacing:-.055em;font-weight:800;margin:18px 0 17px;max-width:650px}
.hero h1 span{display:block;color:var(--muted);font-weight:600;letter-spacing:-.05em}
.hero-text{font-size:16px;color:var(--muted);margin:0 0 25px;max-width:620px}
.hero-action{display:inline-flex;align-items:center;gap:16px;background:var(--accent);color:#0c1a2c;border-radius:8px;padding:11px 17px;font-size:14px;font-weight:750}
html[data-theme=light] .hero-action{color:#fff}
.hero-action:hover{text-decoration:none;filter:brightness(1.08)}
.hero-secondary{display:inline-block;margin-left:15px;color:var(--text);font-size:14px;font-weight:600}
.hero-profile{align-self:stretch;border-left:1px solid var(--line);padding-left:27px;display:flex;flex-direction:column;justify-content:center;min-width:0}
.profile-label{color:var(--faint);font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.08em}
.profile-title{font-size:25px;font-weight:800;letter-spacing:-.04em;margin:8px 0 12px}
.profile-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:12px;color:var(--muted)}
.profile-row strong{color:var(--text);text-align:right;font-size:13px;font-weight:650}
.profile-row:last-of-type{border-bottom:0}
.profile-link{display:block;margin-top:15px;font-size:12px}
.statstrip{margin-top:18px;display:grid;grid-template-columns:repeat(3,1fr);background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.stat{padding:18px 24px;border-right:1px solid var(--line);display:flex;align-items:center;gap:16px}
.stat:last-child{border:0}
.stat strong{font-size:29px;font-weight:800;color:var(--text);letter-spacing:-.05em;font-variant-numeric:tabular-nums;line-height:1.05}
.stat span{font-size:13px;color:var(--muted)}
.notice{border:1px solid color-mix(in srgb,var(--warn) 32%,var(--line));background:var(--warnbg);border-radius:10px;display:flex;align-items:flex-start;gap:12px;padding:15px 17px;color:var(--warn);font-size:13px;margin:20px 0 0}
.notice-icon{height:20px;min-width:20px;border:1px solid var(--warn);border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800}
.notice strong{display:block;font-size:13px;margin-bottom:3px}
.notice p{margin:0;color:var(--text)}
.section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin:36px 0 16px}
.section-heading h2{margin:0;font-size:25px;line-height:1.2;letter-spacing:-.035em;font-weight:800}
.section-heading p{margin:4px 0 0;color:var(--muted);font-size:13px}
.section-heading a{white-space:nowrap;font-size:13px}
.chapter-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}
.chapter-card{min-height:165px;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:12px;display:flex;flex-direction:column;padding:17px 18px 15px;transition:transform .18s,border-color .18s,background .18s}
.chapter-card:hover{transform:translateY(-2px);border-color:var(--accent);background:var(--panel2);text-decoration:none}
.card-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.number{color:var(--accent);font:13px ui-monospace,Consolas,monospace;font-weight:650}
.card-arrow{color:var(--faint);font-size:19px;line-height:1}
.chapter-card h3{margin:0 0 5px;font-size:17px;letter-spacing:-.025em;line-height:1.22}
.chapter-card p{color:var(--muted);font-size:13px;margin:0 0 13px;line-height:1.35}
.chapter-card .group{color:var(--faint);font-size:11px;margin-top:auto}
.home-docs{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin-top:20px}
.priority-card{display:flex;align-items:center;justify-content:space-between;gap:22px;border-radius:12px;padding:24px;border:1px solid var(--accent);background:var(--accentbg);color:var(--text);margin:0 0 24px}.priority-card:hover{text-decoration:none;border-color:var(--text)}.priority-card h3{margin:5px 0;font-size:21px;letter-spacing:-.03em}.priority-card p{color:var(--muted);margin:6px 0;font-size:13px}.priority-card .priority-label,.priority-card .priority-cta{font-size:13px;font-weight:650;color:var(--accent)}.priority-card .priority-cta{white-space:nowrap}@media(max-width:600px){.priority-card{align-items:flex-start;flex-direction:column;gap:12px}}
.quick-card{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:21px;color:var(--text)}
.quick-card h3{margin:0;font-size:18px;letter-spacing:-.03em}
.quick-card p{color:var(--muted);font-size:13px;margin:7px 0 12px}
.quick-card:hover{border-color:var(--accent);text-decoration:none}
.quick-card span{color:var(--accent);font-size:13px;font-weight:650}
.about-panel{border:1px solid var(--line);border-radius:13px;background:var(--panel);padding:22px 26px;margin-top:28px}
.about-panel .prose h3:first-child{margin-top:0}
.about-panel p:last-child{margin-bottom:0}
.chapter-heading{padding:8px 0 27px;border-bottom:1px solid var(--line);margin-bottom:30px}
.chapter-heading h1{font-size:clamp(31px,3.8vw,48px);font-weight:800;line-height:1.12;letter-spacing:-.045em;margin:16px 0 10px;overflow-wrap:anywhere}
.chapter-heading p{font-size:16px;color:var(--muted);margin:0}
.article-grid{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:40px}
.article-toc{min-width:0}
.toc-sticky{position:sticky;top:105px;border-left:1px solid var(--line);padding-left:18px}
.toc-title{font-size:12px;color:var(--text);font-weight:800;margin-bottom:13px}
.article-toc nav a{display:block;color:var(--muted);font-size:12px;line-height:1.4;padding:6px 0;overflow-wrap:anywhere}
.article-toc nav a:hover,.article-toc nav a.current{color:var(--accent);text-decoration:none}
.article-toc nav a.sub{padding-left:9px;font-size:11px}
.toc-note{border-top:1px solid var(--line);margin-top:16px;padding-top:13px;font-size:11px;color:var(--faint)}
.prose{min-width:0;font-size:15px;line-height:1.75;color:var(--text);overflow-wrap:break-word}
.prose p{margin:0 0 17px}
.prose h2,.prose h3,.prose h4{line-height:1.3;font-weight:780;letter-spacing:-.025em;scroll-margin-top:94px}
.prose h2{font-size:25px;margin:33px 0 14px}
.prose h3{font-size:22px;margin:31px 0 12px}
.prose h4{font-size:18px;margin:24px 0 9px}
.prose>h3:first-child,.prose>h2:first-child{margin-top:0}
.prose ul,.prose ol{margin:0 0 20px;padding-left:23px}
.prose li{margin:7px 0;padding-left:2px}
.prose li::marker{color:var(--faint)}
.prose a{font-weight:600;overflow-wrap:anywhere}
.prose a:hover{text-decoration:underline;text-underline-offset:3px}
.prose strong{font-weight:760}
.prose code{font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--accent);background:var(--panel2);border:1px solid var(--line);border-radius:4px;padding:1px 5px;overflow-wrap:anywhere}
.codebox{position:relative;margin:15px 0 22px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--code)}
.codebar{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:9px 12px;border-bottom:1px solid var(--line);color:var(--muted);background:var(--panel);font:11px ui-monospace,Consolas,monospace}
.copy-button{font:12px var(--font);border:1px solid var(--line2);color:var(--muted);background:var(--panel);border-radius:5px;padding:4px 9px}
.copy-button:hover{color:var(--accent);border-color:var(--accent)}
.prose pre{margin:0;padding:16px;overflow:auto;scrollbar-width:thin;background:var(--code);line-height:1.6}
.prose pre code{display:block;white-space:pre;border:0;background:none;color:var(--text);padding:0;font-size:12px;overflow-wrap:normal;line-height:1.6}
.table-wrap{overflow:auto;max-width:100%;border:1px solid var(--line);border-radius:10px;margin:18px 0 22px;background:var(--panel);scrollbar-width:thin}
.prose table{border-collapse:collapse;width:100%;text-align:left;font-size:13px;line-height:1.5;margin:0;min-width:485px}
.prose th{background:var(--panel2);font-weight:800;color:var(--text);border-bottom:1px solid var(--line2);padding:12px 15px;vertical-align:top}
.prose td{padding:12px 15px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--muted)}
.prose tr:last-child td{border-bottom:none}
.prose tr:hover td{background:color-mix(in srgb,var(--accent) 4%,transparent)}
.prose td:first-child{color:var(--text);font-weight:650}
.prose th:nth-child(1){min-width:155px}
.prose th:last-child{min-width:120px}
.catalog-filter{background:var(--panel);border:1px solid var(--line);padding:14px 16px;border-radius:10px;margin-bottom:21px}
.catalog-filter label{display:block;color:var(--text);font-weight:750;font-size:12px;margin-bottom:6px}
.filter-field{display:flex;align-items:center;gap:8px;color:var(--muted)}
.filter-field input{width:100%;min-width:0;padding:9px 12px;background:var(--bg);color:var(--text);border:1px solid var(--line2);border-radius:7px}
#catalogCount{white-space:nowrap;font-size:12px}
.chapter-end{display:flex;align-items:center;justify-content:space-between;gap:15px;border-top:1px solid var(--line);margin-top:32px;padding:20px 0;font-size:12px}
.muted{color:var(--muted)}
.mark-read{border:1px solid var(--line2);border-radius:7px;background:var(--panel);padding:8px 12px;color:var(--muted);font-weight:650;font-size:12px}
.mark-read.is-read{color:var(--success);border-color:var(--success)}
.chapter-pagination{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
.chapter-pagination a{padding:15px;border:1px solid var(--line);border-radius:9px;background:var(--panel);font-size:13px;display:flex;flex-direction:column;gap:5px;color:var(--text)}
.chapter-pagination a span{color:var(--muted);font-size:11px}
.chapter-pagination a:hover{border-color:var(--accent);text-decoration:none}
.chapter-pagination .next{text-align:right}
.site-footer{font-size:11px;color:var(--faint);padding:23px 42px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:20px}
dialog{background:var(--panel);color:var(--text);border:1px solid var(--line2);box-shadow:var(--shadow);border-radius:14px;width:min(670px,calc(100% - 24px));padding:0;max-height:80vh;margin:12vh auto 0}
dialog::backdrop{background:#050910b8;backdrop-filter:blur(4px)}
.search-top{display:flex;align-items:center;padding:15px 18px;gap:13px;border-bottom:1px solid var(--line)}
.search-top input{width:100%;min-width:0;border:none;background:none;outline:none!important;color:var(--text);font-size:16px}
.search-top button{border:1px solid var(--line2);border-radius:6px;background:var(--panel2);padding:5px 8px;color:var(--muted);font-size:11px}
.search-status{font-size:12px;color:var(--muted);padding:12px 18px 6px}
.search-results{overflow:auto;max-height:54vh;padding:0 9px 12px}
.search-result{display:block;width:100%;text-align:left;border:1px solid transparent;background:transparent;color:var(--text);padding:11px 12px;border-radius:8px;margin:2px 0}
.search-result:hover,.search-result.selected{border-color:var(--line2);background:var(--panel2)}
.result-title{font-size:14px;font-weight:750;line-height:1.4;display:block;margin-bottom:3px}
.result-meta{color:var(--accent);font-size:11px;display:block;margin-bottom:4px}
.result-snippet{color:var(--muted);font-size:12px;line-height:1.45;display:block}
mark{background:var(--accentbg);color:var(--accent);border-radius:2px}
.search-footer{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:11px 18px;border-top:1px solid var(--line);color:var(--faint);font-size:11px}
.overlay{display:none}
.toast{position:fixed;right:24px;bottom:22px;background:var(--panel);color:var(--text);border:1px solid var(--line2);border-radius:9px;box-shadow:var(--shadow);padding:11px 16px;font-size:13px;z-index:80;max-width:calc(100% - 48px)}
@media(max-width:1250px){main{padding:32px 32px 50px}.topbar{padding:0 32px}.article-grid{grid-template-columns:minmax(0,1fr) 180px;gap:24px}.hero{padding:27px;gap:23px}.hero-profile{padding-left:20px}.hero h1{font-size:45px}.chapter-card{padding:15px}.stat{padding:16px}.stat span{font-size:12px}}
@media(max-width:1060px){:root{--side:230px}.article-grid{grid-template-columns:minmax(0,1fr)}.article-toc{display:none}.hero{grid-template-columns:1fr}.hero-profile{border-left:0;border-top:1px solid var(--line);padding:20px 0 0}.profile-row{max-width:unset}.chapter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.stat{gap:7px;flex-direction:column;align-items:flex-start}.hero h1{font-size:44px}}
@media(max-width:760px){.sidebar{transform:translateX(-100%);transition:transform .2s ease;width:270px;box-shadow:var(--shadow)}.sidebar.open{transform:none}.overlay.show{display:block;position:fixed;inset:0;background:#0009;z-index:19}.shell{margin-left:0}.topbar{padding:0 15px;height:63px;gap:10px}.mobile-menu{display:grid}.breadcrumb{flex:1}.breadcrumb>a,.breadcrumb .crumb-sep{display:none}.controls{gap:6px}.search-trigger{width:39px;height:39px;justify-content:center;padding:0}.search-trigger .search-label,.search-trigger kbd{display:none}.breadcrumb strong{font-size:12px;max-width:190px}.icon-button{width:39px;height:39px}main{padding:22px 16px 40px}.hero{padding:22px;gap:22px}.hero h1{font-size:38px}.hero-text{font-size:14px}.hero-secondary{display:block;margin:12px 0 0}.stat{padding:12px}.stat strong{font-size:23px}.stat span{font-size:11px}.notice{font-size:12px;padding:12px}.chapter-card{min-height:145px}.chapter-card h3{font-size:16px}.chapter-card p{font-size:12px}.home-docs{grid-template-columns:1fr}.section-heading h2{font-size:23px}.site-footer{padding:20px 16px}.chapter-heading h1{font-size:32px}.chapter-heading{margin-bottom:23px}.about-panel{padding:20px}.prose{font-size:14px}.prose h3{font-size:21px}.chapter-pagination a{padding:12px}.chapter-end{align-items:flex-start}}
@media(max-width:400px){.chapter-grid{grid-template-columns:1fr}.chapter-card{min-height:120px}.stat strong{font-size:21px}.breadcrumb strong{max-width:130px}.hero h1{font-size:34px}.chapter-end{flex-direction:column}}
@media print{.sidebar,.topbar,.site-footer,.article-toc,.chapter-end,.chapter-pagination,dialog,.catalog-filter,.copy-button{display:none!important}.shell{margin:0}main{padding:0;max-width:none}.view[hidden]{display:block!important}.view{break-before:page}.view:first-child{break-before:auto}.article-grid{display:block}.prose table{font-size:10pt}.table-wrap{overflow:visible}.prose pre{white-space:pre-wrap}html{--bg:white;--panel:white;--panel2:#eee;--text:#111;--muted:#333;--accent:#124983;--line:#c5c5c5;--line2:#bbb;--faint:#666;--code:#eee}.hero{border:1px solid #ccc}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
</style>
<noscript><style>.view[hidden]{display:block!important}.controls,.mobile-menu,.mark-read,.chapter-end,.catalog-filter{display:none!important}.article-toc{display:none!important}.article-grid{display:block}.chapter-view{margin-top:42px}.sidebar{position:static;width:auto}.shell{margin-left:0}.side-scroll{overflow:visible}.nav-group{display:inline-block;vertical-align:top;width:220px}.topbar{position:static}.anchor-target{display:block;scroll-margin-top:20px}@media(max-width:760px){.sidebar{transform:none;width:auto}.side-scroll{max-height:300px;overflow:auto}}</style></noscript>
</head>
<body>
<a class="skip" href="#main">К содержанию</a>
<div class="overlay" id="overlay"></div>
<aside class="sidebar" id="sidebar" aria-label="Навигация по справочнику">
<a class="brand" href="#home"><div class="brand-mark">G1</div><div class="brand-text"><strong>База знаний</strong><small>Unitree G1 EDU · v0.4</small></div></a>
<div class="side-scroll"><a class="nav-link home-link" data-nav="home" href="#home"><span class="home-icon" aria-hidden="true">⌂</span>Обзор</a>${nav}</div>
<div class="side-bottom"><div class="progress-line"><span>Прочитано</span><strong id="progressLabel">0 / ${data.length}</strong></div><div class="progress-track"><div class="progress-fill" id="progressFill"></div></div><p>Прогресс чтения, не проверки робота.</p></div>
</aside>
<div class="shell">
<header class="topbar"><button class="icon-button mobile-menu" type="button" id="menuToggle" aria-label="Открыть меню" aria-expanded="false">☰</button><div class="breadcrumb"><a href="#home">База знаний</a><span class="crumb-sep">/</span><strong id="breadcrumb">Обзор</strong></div><div class="controls"><button type="button" class="search-trigger" id="searchOpen" aria-label="Поиск по базе знаний"><span class="search-icon" aria-hidden="true">⌕</span><span class="search-label">Поиск по базе</span><kbd>Ctrl K</kbd></button><button type="button" class="icon-button" id="themeToggle" aria-label="Переключить тему" title="Переключить тему">☼</button></div></header>
<main id="main">
<section class="view" id="view-home" data-view="home">
<div class="hero"><div class="hero-main"><div class="eyebrow">Практическое руководство · 18.12.2026</div><h1>Unitree G1 EDU<span>База знаний</span></h1><p class="hero-text">От настройки пульта и доступа к датчикам до автономной навигации и работы с предметами. Сначала ищем штатную функцию и готовый проект — затем пишем свой код.</p><a class="hero-action" href="#16/autonomous-voice">Настроить автономный голос <span aria-hidden="true">→</span></a><a class="hero-secondary" href="#14">Каталог решений →</a></div>
<div class="hero-profile"><span class="profile-label">Наш экземпляр</span><div class="profile-title">G1 EDU Professional-F</div><div class="profile-row"><span>Степени свободы</span><strong>41 DoF · 29 + 12</strong></div><div class="profile-row"><span>Кисти</span><strong>BrainCo Revo 2 Tactile ×2</strong></div><div class="profile-row"><span>Рабочий ПК</span><strong>Windows</strong></div><div class="profile-row"><span>Прошивка / SSH</span><strong>Не проверено</strong></div><a class="profile-link" href="#15">Паспорт устройства →</a></div></div>
<div class="statstrip"><div class="stat"><strong>14</strong><span>глав и<br>практикумов</span></div><div class="stat"><strong>${catalogCount}</strong><span>готовых<br>решений</span></div><div class="stat"><strong>${links}</strong><span>уникальных<br>ссылок</span></div></div>
<div class="notice"><div class="notice-icon" aria-hidden="true">i</div><div><strong>Статус исследования</strong><p>Редакция 0.4: добавлен автономный голосовой ассистент для PC2; проверка железа впереди. Проекты не устанавливались и не проверялись на нашем физическом роботе.</p></div></div>
<div class="section-heading"><div><h2>Практические задачи</h2></div></div><a class="priority-card" href="#16/autonomous-voice"><div><span class="priority-label">Текущий приоритет</span><h3>Автономный русский ассистент на PC2</h3><p>Микрофон G1 → Whisper → Qwen3 4B → Piper → динамик G1. Без ПК и облака после настройки.</p></div><span class="priority-cta">Открыть практикум →</span></a>
<div class="section-heading"><div><h2>Главы руководства</h2><p>Выбери нужную задачу или двигайся по порядку.</p></div></div><div class="chapter-grid">${homeCards}</div>
<div class="section-heading"><div><h2>Справочные материалы</h2><p>Список решений и конфигурация нашего экземпляра.</p></div></div><div class="home-docs"><a class="quick-card" href="#14"><h3>Каталог репозиториев и приложений</h3><p>Сравнение готовых решений, их назначения и предварительного статуса.</p><span>Открыть каталог →</span></a><a class="quick-card" href="#15"><h3>Паспорт и журнал проверки</h3><p>Характеристики, версии ПО, неизвестные параметры и реальные результаты.</p><span>Открыть паспорт →</span></a></div>
<div class="about-panel"><article class="prose" data-article="home">${marked.parse(about)}</article></div>
</section>
${sections}
</main><footer class="site-footer"><span>Unitree G1 EDU · исследовательская база v0.4</span><span>18 декабря 2026 г.</span></footer>
</div>
<dialog id="searchDialog" aria-label="Поиск по базе знаний"><div class="search-top"><span class="search-icon" aria-hidden="true">⌕</span><input id="searchInput" type="search" autocomplete="off" placeholder="Найти функцию, команду или проект…" aria-label="Поиск по базе знаний"><button type="button" id="searchClose">Esc</button></div><div class="search-status" id="searchStatus" aria-live="polite"></div><div class="search-results" id="searchResults" aria-label="Результаты поиска"></div><div class="search-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> выбор&nbsp;&nbsp; <kbd>Enter</kbd> открыть</span><span>Поиск по всему тексту</span></div></dialog>
<div class="toast" id="toast" hidden role="status"></div>
<script>
const chapters=${JSON.stringify(data)};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const storage={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let read=new Set(storage.get('g1-read-v2',storage.get('g1-read-v1',[]).map(x=>String(x)==='13'?'14':String(x)==='14'?'15':String(x))).map(String));
let theme=storage.get('g1-theme-v1','dark');
const views=$$('.view');
let active='home';
const escHtml=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function setTheme(){document.documentElement.dataset.theme=theme;$('#themeToggle').textContent=theme==='dark'?'☼':'☾';$('#themeToggle').title=theme==='dark'?'Светлая тема':'Тёмная тема';$('#themeToggle').setAttribute('aria-label',$('#themeToggle').title)}
setTheme();$('#themeToggle').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';storage.set('g1-theme-v1',theme);setTheme()});
function updateRead(){
  const n=chapters.filter(c=>read.has(String(c[0]))).length;
  $('#progressLabel').textContent=n+' / '+chapters.length;
  $('#progressFill').style.width=(n/chapters.length*100)+'%';
  $$('.nav-link[data-nav]').forEach(a=>a.classList.toggle('read',read.has(a.dataset.nav)));
  $$('.mark-read').forEach(b=>{const state=read.has(b.dataset.read);b.classList.toggle('is-read',state);b.textContent=state?'✓ Прочитано':'Отметить прочитанным';b.setAttribute('aria-pressed',String(state))});
}
$$('.mark-read').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.read;read.has(id)?read.delete(id):read.add(id);storage.set('g1-read-v2',Array.from(read));updateRead()}));updateRead();
let toastTimer;
function notify(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},1800)}
function closeMenu(){$('#sidebar').classList.remove('open');$('#overlay').classList.remove('show');$('#menuToggle').setAttribute('aria-expanded','false')}
$('#menuToggle').addEventListener('click',()=>{const open=!$('#sidebar').classList.contains('open');$('#sidebar').classList.toggle('open',open);$('#overlay').classList.toggle('show',open);$('#menuToggle').setAttribute('aria-expanded',String(open))});$('#overlay').addEventListener('click',closeMenu);
const index=[];
$$('[data-article]').forEach(article=>{
 const id=article.dataset.article, chapter=chapters.find(c=>String(c[0])===id), chapterTitle=chapter?chapter[1]:'Обзор';
 let heading=chapterTitle, headingId='', count=0;
 const toc=$('[data-toc="'+id+'"]');
 $$('h2,h3,h4',article).forEach(h=>{
  count++;if(!h.id)h.id='c'+id+'-h'+count;
  if(toc){const a=document.createElement('a');a.href='#'+id+'/'+h.id;a.textContent=h.textContent;if(h.tagName==='H4')a.classList.add('sub');toc.append(a)}
 });
 // Keep every original paragraph, list, table row, code block and heading searchable.
 Array.from(article.children).forEach((el,i)=>{
  if(el.matches('h2,h3,h4')){heading=el.textContent;headingId=el.id;index.push({id,chapterTitle,heading,anchor:headingId,text:heading,headingOnly:true});return}
  if(el.matches('.chapter-end,.chapter-pagination,.catalog-filter'))return;
  const nodes=el.tagName==='TABLE'?$$('tbody tr',el):el.matches('UL,OL')?Array.from(el.children):[el];
  nodes.forEach((node,j)=>{if(!node.id)node.id='c'+id+'-b'+i+'-'+j;const txt=node.textContent.trim().replace(/\s+/g,' ');if(txt)index.push({id,chapterTitle,heading,anchor:node.id,text:txt})})
 });
 $$('table',article).forEach(table=>{const wrapper=document.createElement('div');wrapper.className='table-wrap';wrapper.tabIndex=0;wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','Прокручиваемая таблица');table.before(wrapper);wrapper.append(table)});
 $$('pre',article).forEach(pre=>{const holder=document.createElement('div');holder.className='codebox';const bar=document.createElement('div');bar.className='codebar';const lang=document.createElement('span');lang.textContent=($('code',pre)?.className.match(/language-([\w-]+)/)||[])[1]||'Терминал';const b=document.createElement('button');b.type='button';b.className='copy-button';b.textContent='Копировать';b.addEventListener('click',async()=>{const raw=($('code',pre)||pre).textContent;try{await navigator.clipboard.writeText(raw)}catch{const t=document.createElement('textarea');t.value=raw;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok){notify('Не удалось скопировать. Выдели код вручную.');return}}b.textContent='Скопировано';notify('Код скопирован');setTimeout(()=>b.textContent='Копировать',1500)});bar.append(lang,b);pre.before(holder);holder.append(bar,pre)});
});
$$('a[href^="http"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
const catalog=$('#catalogSearch');
if(catalog){const rows=$$('#view-14 article table tbody tr');catalog.addEventListener('input',()=>{const terms=catalog.value.toLowerCase().trim().split(/\s+/).filter(Boolean);let n=0;rows.forEach(r=>{const ok=terms.every(t=>r.textContent.toLowerCase().includes(t));r.hidden=!ok;if(ok)n++});$('#catalogCount').textContent=n+' из '+rows.length})}
function navigate(){
 const raw=(location.hash||'#home').slice(1),[id,anchor]=raw.split('/');
 if(id==='main')return;
 active=views.some(v=>v.dataset.view===id)?id:'home';
 views.forEach(v=>v.hidden=v.dataset.view!==active);
 $$('.nav-link[data-nav]').forEach(a=>{const on=a.dataset.nav===active;a.classList.toggle('active',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 $('#breadcrumb').textContent=chapters.find(c=>String(c[0])===active)?.[1]||'Обзор';
 document.title=(active==='home'?'Обзор':$('#breadcrumb').textContent)+' · G1 EDU / База знаний';
 closeMenu();const dest=anchor&&document.getElementById(anchor);
 const currentToc=$('[data-toc="'+active+'"]');if(currentToc)$$('a',currentToc).forEach(a=>a.classList.toggle('current',a.hash==='#'+active+'/'+anchor));
 if(dest){if(dest.closest('tr[hidden]')&&catalog){catalog.value='';catalog.dispatchEvent(new Event('input'))}requestAnimationFrame(()=>dest.scrollIntoView({block:'start',behavior:'smooth'}))}
 else window.scrollTo({top:0,left:0,behavior:'instant'});
}
window.addEventListener('hashchange',navigate);navigate();
const dialog=$('#searchDialog'),input=$('#searchInput'),resultBox=$('#searchResults');let selected=-1, results=[];
const titleIndex=chapters.map(([id,chapterTitle,text])=>({id:String(id),chapterTitle,heading:chapterTitle,anchor:'',text,headingOnly:true}));
function highlight(s,terms){if(!terms.length)return escHtml(s);const lower=s.toLowerCase();let i=0,out='';while(i<s.length){const match=terms.find(t=>lower.startsWith(t,i));if(match){out+='<mark>'+escHtml(s.slice(i,i+match.length))+'</mark>';i+=match.length}else{out+=escHtml(s[i]);i++}}return out}
function renderSearch(){
 const q=input.value.trim().toLowerCase(),terms=q.split(/\s+/).filter(Boolean);
 if(!terms.length){results=titleIndex.slice(0,chapters.length);$('#searchStatus').textContent='Быстрый переход к главе'}
 else{
  const ranked=[...titleIndex,...index].map(r=>{const t=r.text.toLowerCase(),h=(r.heading+' '+r.chapterTitle).toLowerCase();if(!terms.every(k=>(t+' '+h).includes(k)))return null;const score=terms.reduce((s,k)=>s+(t.includes(k)?5:0)+(r.headingOnly&&h.includes(k)?10:0)+(h.includes(k)?2:0),0)+(t.includes(q)?5:0)+(r.anchor?0:8);return {r,score}}).filter(Boolean).sort((a,b)=>b.score-a.score);results=ranked.slice(0,45).map(v=>v.r);$('#searchStatus').textContent=ranked.length?'Найдено: '+ranked.length+' · показано '+results.length:'Ничего не найдено. Попробуй другое слово.'}
 selected=results.length?0:-1;
 resultBox.innerHTML=results.map((r,i)=>{
  const found=terms.length?r.text.toLowerCase().indexOf(terms[0]):-1, start=Math.max(0,found-50);const sn=(start?'…':'')+r.text.slice(start,start+188)+(r.text.length>start+188?'…':'');
  return '<button type="button" class="search-result'+(i===selected?' selected':'')+'" data-index="'+i+'"><span class="result-meta">'+escHtml(r.id==='home'?'Обзор':'Глава '+r.id+' · '+r.chapterTitle)+'</span><span class="result-title">'+highlight(r.heading,terms)+'</span><span class="result-snippet">'+highlight(sn,terms)+'</span></button>';
 }).join('');
}
function openSearch(){if(!dialog.open){dialog.showModal();input.value='';renderSearch();input.focus()}}
function closeSearch(){if(dialog.open)dialog.close()}
function choose(i){const r=results[i];if(!r)return;closeSearch();const hash='#'+r.id+(r.anchor?'/'+r.anchor:'');if(location.hash===hash)navigate();else location.hash=hash}
$('#searchOpen').addEventListener('click',openSearch);$('#searchClose').addEventListener('click',closeSearch);input.addEventListener('input',renderSearch);
dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeSearch()}});
resultBox.addEventListener('click',e=>{const el=e.target.closest('[data-index]');if(el)choose(Number(el.dataset.index))});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();dialog.open?closeSearch():openSearch();return}
 if(!dialog.open)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!results.length)return;selected=(selected+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;$$('.search-result',resultBox).forEach((b,i)=>b.classList.toggle('selected',i===selected));$('.search-result.selected',resultBox)?.scrollIntoView({block:'nearest'});}
 if(e.key==='Enter'&&document.activeElement===input){e.preventDefault();choose(selected)}
});
</script>
</body></html>`;
fs.mkdirSync(path.join(root, 'dist'), {recursive:true});
fs.writeFileSync(path.join(root, 'dist/index.html'),html);
console.log({catalogCount,links,htmlBytes:Buffer.byteLength(html),chapters:data.length});
