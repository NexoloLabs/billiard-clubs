import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { site } from './catalog';
import './base.css';
import './page.css';
import './tools.css';
import './small.css';
import './motion.css';
import './stills.css';
import './light.css';
import { Icon } from './icons';
import { Projection } from './performance';

const curtainBoot = `(()=>{
  const root=document.documentElement;
  if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')return;
  root.dataset.enter='waiting';
  root.dataset.readiness='pending';
  const skip=()=>root.removeAttribute('data-enter');
  const cancel=e=>{
    if(e.target?.closest?.('[data-repeat]') && e.type==='click'){location.reload();return;}
    if(e.key==='Escape'||e.target?.closest?.('[data-emergency]'))skip();
  };
  document.addEventListener('keydown',cancel);
  document.addEventListener('click',cancel);
  const rescue=setTimeout(()=>{
    if(root.dataset.enter!=='waiting')return;
    root.dataset.enter='error';
    const host=document.getElementById('curtain');
    host?.setAttribute('aria-busy','false');
  },9000);
  const release=new MutationObserver(()=>{
    if(!root.dataset.enter){
      clearTimeout(rescue);release.disconnect();
      document.removeEventListener('click',cancel);
      document.removeEventListener('keydown',cancel);
    }
  });
  release.observe(root,{attributes:true,attributeFilter:['data-enter']});
})();`;

const headline = localFont({
  src: './InterTight.woff2',
  weight: '500',
  variable: '--display',
  display: 'swap',
  adjustFontFallback: 'Arial',
  preload: true,
});
const copy = localFont({
  src: './GolosText.woff2',
  weight: '400 600',
  variable: '--text',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="ru" className={headline.variable + ' ' + copy.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: curtainBoot }} />
      </head>
      <body>
        <div id="curtain" role="status" aria-busy="true">
          <span className="logo" aria-hidden="true">
            <Icon name="mark" />
            <span className="glow">
              <Icon name="mark" />
            </span>
          </span>
          <span data-loading="">{site.name} · Готовим зал</span>
          <span data-error="">
            Не удалось открыть сайт полностью.{' '}
            <button type="button" data-repeat="">
              Повторить
            </button>
          </span>
          <button type="button" data-emergency="">
            Открыть доступную версию
          </button>
        </div>
        {children}
        <noscript>
          <p className="no-script">Для подготовки сообщения включите JavaScript.</p>
        </noscript>
        <Projection />
      </body>
    </html>
  );
}
