import * as THREE from 'three';

export interface AgencyServiceCategory {
  id: string;
  name: string;
  badge: string;
  kind: 'saas' | 'web' | 'software' | 'ai';
  headline: string;
  turnaround: string;
  summary: string;
  services: {
    title: string;
    detail: string;
  }[];
  deliverables: string[];
}

export const AGENCY_SERVICE_CATEGORIES: AgencyServiceCategory[] = [
  {
    id: 'custom-saas',
    name: 'Custom SaaS Platforms',
    badge: 'Core SaaS Engineering',
    kind: 'saas',
    headline: 'Full-Stack Multi-Tenant SaaS Engineering',
    turnaround: 'MVP in 4–6 wks',
    summary:
      'End-to-end product architecture engineered for recurring revenue, multi-tenant scale, and enterprise onboarding.',
    services: [
      {
        title: 'Multi-Tenant SaaS Architecture',
        detail: 'Isolated workspaces, RBAC permissions, SSO/OAuth authentication, and custom domains.',
      },
      {
        title: 'Subscription & Metered Billing',
        detail: 'Stripe checkout, tiered plans, seat-based invoicing, trials, and automated webhooks.',
      },
      {
        title: 'Real-Time Dashboards & APIs',
        detail: 'Live analytics, REST & GraphQL APIs, event streams, and customer admin consoles.',
      },
    ],
    deliverables: ['MVP in 4–6 wks', 'Full IP Ownership', 'Stripe & SSO', 'Cloud CI/CD'],
  },
  {
    id: 'custom-websites',
    name: 'Custom Websites & Commerce',
    badge: 'Web & E-Commerce',
    kind: 'web',
    headline: 'Bespoke Marketing Websites & Headless Storefronts',
    turnaround: 'Ships in 2–3 wks',
    summary:
      'High-converting digital flagships, custom storefronts, and interactive 3D experiences engineered for Core Web Vitals.',
    services: [
      {
        title: 'SaaS Marketing & Launch Sites',
        detail: 'Conversion-focused landing pages, bespoke design systems, and crisp motion craft.',
      },
      {
        title: 'Custom E-Commerce & Checkout',
        detail: 'Headless storefronts, custom cart stacks, inventory sync, and multi-currency flows.',
      },
      {
        title: 'Interactive 3D, CMS & Technical SEO',
        detail: 'WebGL product showcases, headless CMS publishing, schema markup, and sub-second loads.',
      },
    ],
    deliverables: ['99+ Lighthouse', 'Headless CMS', '3D & Motion', 'SEO Architecture'],
  },
  {
    id: 'custom-software',
    name: 'Custom Business Software',
    badge: 'Internal Systems & Portals',
    kind: 'software',
    headline: 'Tailored ERPs, CRMs & B2B Client Portals',
    turnaround: 'Weekly sprints',
    summary:
      'Replace fragmented spreadsheets and off-the-shelf bloat with purpose-built internal operations platforms.',
    services: [
      {
        title: 'Custom CRM & ERP Platforms',
        detail: 'Pipeline tracking, order fulfillment, vendor management, and financial reporting suites.',
      },
      {
        title: 'Branded B2B Client Portals',
        detail: 'Secure file hubs, milestone trackers, ticketing, invoicing, and executive approvals.',
      },
      {
        title: 'API Sync & Legacy Modernization',
        detail: 'Connect Salesforce, Slack, QuickBooks, and migrate legacy databases cleanly to cloud.',
      },
    ],
    deliverables: ['Zero Bloat', 'Custom APIs', 'Audit Logging', 'Role Security'],
  },
  {
    id: 'ai-cloud',
    name: 'AI, Cloud & Retainers',
    badge: 'AI & Scaling Squad',
    kind: 'ai',
    headline: 'AI Workflow Copilots, DevOps & Product Scaling',
    turnaround: '99.9% SLA',
    summary:
      'Embed applied AI capabilities, harden cloud infrastructure, and keep shipping weekly with a dedicated CartStacks squad.',
    services: [
      {
        title: 'Custom AI Copilots & RAG Agents',
        detail: 'Document intelligence, automated support triage, and private LLM workflows over your data.',
      },
      {
        title: 'Cloud Architecture & DevOps',
        detail: 'AWS, GCP & Vercel deployments, zero-downtime releases, automated backups, and observability.',
      },
      {
        title: 'Dedicated Product Retainer Squad',
        detail: 'Senior engineers & designers delivering weekly features, QA automation, and roadmap velocity.',
      },
    ],
    deliverables: ['AI Automation', '99.9% Uptime', 'Weekly Demos', 'Dedicated Squad'],
  },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      linesDrawn += 1;
      if (linesDrawn >= maxLines) return currentY + lineHeight;
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }

  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }

  return currentY;
}

/**
 * Draws the CartStacks isometric stacked-cube icon mark directly in Canvas2D.
 */
function drawCartStacksMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color = '#f2f7f5',
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Top open chevron diamond
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(42, -18);
  ctx.lineTo(0, -42);
  ctx.lineTo(-42, -18);
  ctx.lineTo(0, 6);
  ctx.stroke();

  // Middle stacked chevron
  ctx.beginPath();
  ctx.moveTo(-42, 4);
  ctx.lineTo(0, 28);
  ctx.lineTo(42, 4);
  ctx.stroke();

  // Bottom stacked chevron
  ctx.beginPath();
  ctx.moveTo(-42, 26);
  ctx.lineTo(0, 50);
  ctx.lineTo(42, 26);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the high-resolution CartStacks Full Custom Website & Software Services Directory
 * onto an offscreen 2048x1280 2D canvas used as a live CanvasTexture on the 3D laptop OLED screen.
 */
export function paintWorkspaceScreen(
  canvas: HTMLCanvasElement,
  selectedServiceId: string,
): void {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const activeCategory =
    AGENCY_SERVICE_CATEGORIES.find((s) => s.id === selectedServiceId) ??
    AGENCY_SERVICE_CATEGORIES[0];

  const fontStack = '"Geist", "Inter", system-ui, -apple-system, sans-serif';

  // Deep obsidian OLED canvas base
  ctx.fillStyle = '#050b09';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient emerald bloom inside screen
  const bgGlow = ctx.createRadialGradient(
    width * 0.65,
    height * 0.14,
    30,
    width * 0.65,
    height * 0.14,
    width * 0.65,
  );
  bgGlow.addColorStop(0, 'rgba(52, 211, 153, 0.13)');
  bgGlow.addColorStop(0.55, 'rgba(16, 185, 129, 0.03)');
  bgGlow.addColorStop(1, 'rgba(5, 11, 9, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // Top macOS / CartStacks window chrome bar
  const chromeH = 92;
  ctx.fillStyle = '#0b1411';
  ctx.fillRect(0, 0, width, chromeH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, chromeH - 2, width, 2);

  // Traffic light dots
  const dotY = chromeH / 2 + 8;
  for (let idx = 0; idx < 3; idx++) {
    ctx.beginPath();
    ctx.arc(64 + idx * 34, dotY, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
  }

  // Centered window title
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillStyle = '#9db0aa';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CartStacks — Custom Website & Software Services', width / 2, dotY);

  // Right status badge
  ctx.textAlign = 'right';
  ctx.fillStyle = '#34d399';
  ctx.font = `500 23px ${fontStack}`;
  ctx.fillText('Full-Cycle Agency', width - 56, dotY);

  // Layout split: left service directory sidebar + right full service breakdown
  const sidebarW = 635;
  ctx.fillStyle = '#040907';
  ctx.fillRect(0, chromeH, sidebarW, height - chromeH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(sidebarW - 2, chromeH, 2, height - chromeH);

  // Sidebar header
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 22px ${fontStack}`;
  ctx.fillStyle = '#9db0aa';
  ctx.fillText('Service Catalog (4 Pillars)', 48, chromeH + 60);

  // Sidebar service category items
  let itemY = chromeH + 88;
  const itemH = 88;
  const itemGap = 16;

  AGENCY_SERVICE_CATEGORIES.forEach((cat, idx) => {
    const isSelected = cat.id === activeCategory.id;
    drawRoundedRect(ctx, 42, itemY, sidebarW - 84, itemH, 20);
    if (isSelected) {
      ctx.fillStyle = '#0f1a17';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.stroke();
    }

    // Numbered pill index
    drawRoundedRect(ctx, 64, itemY + 24, 42, 40, 10);
    ctx.fillStyle = isSelected ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.font = `600 20px ${fontStack}`;
    ctx.fillStyle = isSelected ? '#34d399' : '#9db0aa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${idx + 1}`, 85, itemY + 45);

    ctx.textAlign = 'left';
    ctx.font = `${isSelected ? 600 : 500} 24px ${fontStack}`;
    ctx.fillStyle = isSelected ? '#f2f7f5' : '#9db0aa';
    ctx.fillText(cat.name, 122, itemY + itemH / 2 + 1);

    itemY += itemH + itemGap;
  });

  // Left-bottom active engagement summary card
  const excerptY = itemY + 22;
  const excerptH = height - excerptY - 46;
  drawRoundedRect(ctx, 42, excerptY, sidebarW - 84, excerptH, 22);
  ctx.fillStyle = '#0a1210';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 21px ${fontStack}`;
  ctx.fillStyle = '#34d399';
  ctx.fillText(`${activeCategory.badge}  ·  ${activeCategory.turnaround}`, 72, excerptY + 50);

  ctx.font = `400 23px ${fontStack}`;
  ctx.fillStyle = '#9db0aa';
  drawWrappedText(ctx, activeCategory.summary, 72, excerptY + 94, sidebarW - 144, 36, 4);

  // Small CartStacks mark footer inside left card
  drawCartStacksMark(ctx, 90, excerptY + excerptH - 44, 0.34, '#34d399');
  ctx.font = `600 21px ${fontStack}`;
  ctx.fillStyle = '#f2f7f5';
  ctx.textBaseline = 'middle';
  ctx.fillText('CartStacks Engineering', 120, excerptY + excerptH - 42);

  // Right pane: Agency Header Bar + Detailed Service Lineup + Deliverable Chips
  const rightX = sidebarW + 52;
  const rightW = width - rightX - 52;

  // Top capability banner
  const promptY = chromeH + 44;
  const promptH = 104;
  drawRoundedRect(ctx, rightX, promptY, rightW, promptH, 24);
  ctx.fillStyle = '#0f1a17';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 27px ${fontStack}`;
  ctx.fillStyle = '#f2f7f5';
  ctx.fillText(activeCategory.headline, rightX + 34, promptY + promptH / 2, rightW - 220);

  // Emerald CTA pill badge on banner right
  const pillW = 166;
  const pillH = 48;
  drawRoundedRect(ctx, rightX + rightW - pillW - 24, promptY + (promptH - pillH) / 2, pillW, pillH, 24);
  ctx.fillStyle = '#34d399';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `600 20px ${fontStack}`;
  ctx.fillStyle = '#04110c';
  ctx.fillText(activeCategory.turnaround, rightX + rightW - pillW / 2 - 24, promptY + promptH / 2 + 1);

  // Detailed Full Service Listout Card
  const cardY = promptY + promptH + 30;
  const cardH = height - cardY - 46;
  drawRoundedRect(ctx, rightX, cardY, rightW, cardH, 28);
  ctx.fillStyle = 'rgba(12, 22, 19, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.stroke();

  const headerY = cardY + 58;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 26px ${fontStack}`;
  ctx.fillStyle = '#f2f7f5';
  ctx.fillText('Included Website & Software Services', rightX + 42, headerY);

  ctx.textAlign = 'right';
  ctx.font = `500 21px ${fontStack}`;
  ctx.fillStyle = '#34d399';
  ctx.fillText('End-to-end delivery · Full IP', rightX + rightW - 42, headerY);

  // Divider line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(rightX + 42, headerY + 24, rightW - 84, 2);

  // Structured 3-item service listout
  ctx.textAlign = 'left';
  let rowY = headerY + 56;
  const rowH = 162;
  const rowGap = 20;

  activeCategory.services.forEach((svc, idx) => {
    drawRoundedRect(ctx, rightX + 40, rowY, rightW - 80, rowH, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.stroke();

    // Emerald checkmark circle
    ctx.beginPath();
    ctx.arc(rightX + 78, rowY + 46, 16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(rightX + 71, rowY + 46);
    ctx.lineTo(rightX + 76, rowY + 51);
    ctx.lineTo(rightX + 86, rowY + 40);
    ctx.stroke();

    // Service title + index tag
    ctx.textBaseline = 'alphabetic';
    ctx.font = `600 26px ${fontStack}`;
    ctx.fillStyle = '#f2f7f5';
    ctx.fillText(svc.title, rightX + 112, rowY + 54);

    ctx.textAlign = 'right';
    ctx.font = `500 19px ${fontStack}`;
    ctx.fillStyle = 'rgba(157, 176, 170, 0.72)';
    ctx.fillText(`0${idx + 1}`, rightX + rightW - 66, rowY + 52);

    // Service description
    ctx.textAlign = 'left';
    ctx.font = `400 23px ${fontStack}`;
    ctx.fillStyle = '#9db0aa';
    drawWrappedText(ctx, svc.detail, rightX + 112, rowY + 96, rightW - 184, 34, 2);

    rowY += rowH + rowGap;
  });

  // Deliverable chips footer row
  let chipX = rightX + 42;
  const chipY = cardY + cardH - 86;
  const chipH = 48;
  ctx.font = `500 21px ${fontStack}`;

  activeCategory.deliverables.forEach((tag, idx) => {
    const isHighlight = idx === 0;
    const textW = ctx.measureText(tag).width;
    const chipW = textW + 40;

    if (chipX + chipW <= rightX + rightW - 36) {
      drawRoundedRect(ctx, chipX, chipY, chipW, chipH, chipH / 2);
      ctx.fillStyle = isHighlight ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255, 255, 255, 0.035)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isHighlight ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();

      ctx.fillStyle = isHighlight ? '#34d399' : '#d7e4df';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, chipX + 20, chipY + chipH / 2 + 1);
      chipX += chipW + 14;
    }
  });
}

/**
 * Procedural fine brushed-aluminum micro-grain bump texture for realistic CNC anodizing.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const streak = 118 + Math.floor(Math.sin(y * 1.7) * 8 + (Math.random() - 0.5) * 18);
      ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 650; i++) {
      const v = 108 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 18 + Math.random() * 40, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Soft radial contact shadow plane texture so the laptop sits firmly grounded.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.52, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.8, 'rgba(4, 16, 12, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Engraved CartStacks stacked-layers cube emblem rendered on the anodized back of the 3D laptop lid.
 */
export function createLidEmblemTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);

    // Draw CartStacks isometric stacked cube mark + wordmark cleanly on the brushed lid
    drawCartStacksMark(ctx, 118, height / 2 - 4, 0.72, 'rgba(232, 245, 240, 0.88)');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 54px "Geist", "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(242, 247, 245, 0.9)';
    ctx.fillText('Cart', 168, height / 2 + 2);
    const cartW = ctx.measureText('Cart').width;

    ctx.font = '300 54px "Geist", "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(210, 228, 221, 0.82)';
    ctx.fillText('Stacks', 168 + cartW, height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
