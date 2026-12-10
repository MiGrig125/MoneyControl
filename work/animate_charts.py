from pathlib import Path
r=Path('C:/Users/messe/OneDrive/Desktop/Site/MoneyControl')
p=r/'js/analytics.js';s=p.read_text(encoding='utf-8-sig')
s=s.replace('<circle cx="90" cy="90" r="65" fill="none" stroke="${this.colors[i]}"','<circle class="chart-ring" style="--ring-segment:${n} ${100-n};--ring-duration:${Math.max(120,n*10)}ms;--ring-delay:${offset*10}ms" cx="90" cy="90" r="65" fill="none" stroke="${this.colors[i]}"')
s=s.replace('<rect x="${x+(j?2:-bw-2)}"','<rect class="chart-bar" style="--bar-delay:${Math.min(i,12)*45+j*35}ms;transform-origin:0px ${top+plotH}px" x="${x+(j?2:-bw-2)}"')
s=s.replace("  renderAnalytics() {",'''  observeCharts() {
    if (!('IntersectionObserver' in window)) return;
    if (!this.chartObserver) this.chartObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('chart-visible', entry.isIntersecting));
    }, {threshold: 0.15});
    ['trend-chart','donut-chart'].forEach(id => {
      const chart = document.getElementById(id);
      chart.classList.remove('chart-visible');
      this.chartObserver.unobserve(chart);
      this.chartObserver.observe(chart);
    });
  },
  renderAnalytics() {''')
s=s.replace("  }\n});","    this.observeCharts();\n  }\n});")
p.write_text(s,encoding='utf-8')
p=r/'css/style.css';s=p.read_text(encoding='utf-8-sig');s+='''
/* Reveal charts only when they enter the viewport. */
@keyframes ring-fill{from{stroke-dasharray:0 100}to{stroke-dasharray:var(--ring-segment)}}
@keyframes bar-grow{from{transform:scaleY(0);opacity:.35}to{transform:scaleY(1);opacity:1}}
.chart-visible .chart-ring{animation:ring-fill var(--ring-duration) linear var(--ring-delay) both}
.chart-visible .chart-bar{animation:bar-grow .65s cubic-bezier(.22,.7,.25,1) var(--bar-delay) both;transform-box:view-box}
body.motion-off .chart-ring,body.motion-off .chart-bar{animation:none!important}
@media(prefers-reduced-motion:reduce){.chart-ring,.chart-bar{animation:none!important}}
''';p.write_text(s,encoding='utf-8')
