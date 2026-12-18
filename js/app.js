/* 武威市无人机河道自动巡检系统 · 前端演示
 * 真实地图 + 真实河道中心线；无人机遥测与 AI 识别事件为浏览器内仿真。
 */
(() => {
  'use strict';

  const DATA = window.WUWEI_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;color:#fff;font-family:sans-serif">数据文件加载失败，请确认 assets/data.js 已生成。</div>';
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const BASE_KM = 86.4;           // 今日累计演示基准
  const HOLD_MS = 2600;           // AI 识别悬停时间
  const R_EARTH = 6371008.8;
  const DEFAULT_SETTINGS = {
    batteryReturn: 22,
    detectRadius: 420,
    simSpeed: 150
  };
  // 问题照片占位图：标签分别为“图片1”“图片2”，替换 assets/photos 下同名文件即可换成真实照片。
  const PHOTO_LIST = [
    { label: '图片1', src: 'assets/photos/photo-1.svg', alt: '无人机巡检问题照片 图片1' },
    { label: '图片2', src: 'assets/photos/photo-2.svg', alt: '无人机巡检问题照片 图片2' }
  ];
  const ISSUE_TEMPLATES = [
    { category: 'debris', title: '漂浮物聚集', note: '河道回水区发现成片漂浮物。' },
    { category: 'debris', title: '大面积漂浮物', note: '漂浮物带沿河道延伸，长度约数十米。' },
    { category: 'debris', title: '岸边垃圾堆积', note: '岸坡发现生活垃圾堆放。' },
    { category: 'sand', title: '疑似非法采砂', note: '河道内发现采砂设备与砂石堆料。' },
    { category: 'sand', title: '河道内采砂迹象', note: '河床疑似被机械扰动。' },
    { category: 'dump', title: '疑似倾倒建筑垃圾', note: '岸坡发现新鲜建筑垃圾。' },
    { category: 'dump', title: '建筑废弃物堆放', note: '河道管理范围内堆放建筑废料。' },
    { category: 'sewage', title: '疑似排污口', note: '岸坡发现疑似排水口，水体颜色异常。' },
    { category: 'sewage', title: '水面异常发白', note: '局部水面出现异常泡沫与浑浊。' },
    { category: 'bank', title: '岸线坍塌', note: '岸坡出现局部坍塌。' },
    { category: 'bank', title: '护岸损坏', note: '护岸结构出现破损。' },
    { category: 'occupation', title: '河道内违规搭建', note: '河道管理范围内发现临时搭建物。' },
    { category: 'occupation', title: '疑似河道占用', note: '河道滩地存在物料堆放。' },
    { category: 'agri', title: '农业废弃物堆积', note: '岸边发现废弃农膜与秸秆。' },
    { category: 'agri', title: '废弃农膜', note: '岸坡发现废弃农膜。' }
  ];

  const CATEGORY = {
    debris: {
      label: '漂浮物', color: '#ffb24a',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2 8.6c2-1.8 4-1.8 6 0s4 1.8 6 0M2 12.4c2-1.8 4-1.8 6 0s4 1.8 6 0"/></svg>'
    },
    sand: {
      label: '非法采砂', color: '#ff6b6b',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h10M4.8 11.2 8 4.5l3.2 6.7M8 4.5V2.6M6.7 8.8h2.6"/></svg>'
    },
    dump: {
      label: '建筑垃圾', color: '#ff9f43',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.2h8l-.8 8.6H4.8L4 5.2ZM3 5.2h10M6.4 8v3.6M9.6 8v3.6"/></svg>'
    },
    sewage: {
      label: '疑似排污', color: '#c084fc',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2c2.2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.8-4 4-7Z"/><path d="M6.4 10.2c.4 1 1.2 1.6 2.2 1.6"/></svg>'
    },
    bank: {
      label: '岸线损坏', color: '#facc15',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14h12M4 12l4-9 4 9M6.2 8.8h3.6"/></svg>'
    },
    occupation: {
      label: '违规搭建', color: '#f472b6',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14V5l5-3 5 3v9M6 14V9.4h4V14"/></svg>'
    },
    agri: {
      label: '农业废弃物', color: '#a3e635',
      icon: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14c0-4.2 3.6-7.8 8-8.6-.8 4.2-3.8 7-8 7.6M4 14l4-4"/></svg>'
    }
  };

  const STATUS_LABEL = { pending: '待核实', assigned: '已派单', resolved: '已处置' };
  const WEATHER = {
    0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇',
    51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 61: '小雨', 63: '中雨', 65: '大雨',
    71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '阵雨', 82: '强阵雨',
    95: '雷暴', 96: '雷暴冰雹', 99: '强雷暴'
  };
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  const state = {
    running: true,
    paused: false,
    emergencyStop: false,
    selectedDroneId: DATA.drones[0]?.id || null,
    selectedRouteId: DATA.drones[0]?.routeId || DATA.routes[0]?.id || null,
    activeEventId: null,
    events: [],
    dynamicEvents: [],
    routesById: new Map(),
    drones: new Map(),
    weather: null,
    settings: { ...DEFAULT_SETTINGS },
    photoEventId: null,
    photoIndex: 0,
    photoReturnFocus: null,
    lastFrame: 0,
    lastUi: 0,
    toastTimer: null,
    mapReady: false,
    baseLayer: 'satellite',
    baseVisible: true
  };
  let eventSerial = 100;

  let map;
  let satelliteLayer;
  let streetLayer;
  let labelsLayer;

  const dom = {
    mapStage: $('#mapStage'),
    mapLoading: $('#mapLoading'),
    runPill: $('#runPill'),
    runText: $('#runText'),
    weatherText: $('#weatherText'),
    weatherPill: $('#weatherPill'),
    weatherIcon: $('#weatherIcon'),
    clockDate: $('#clockDate'),
    clockTime: $('#clockTime'),
    btnInfo: $('#btnInfo'),
    btnParams: $('#btnParams'),
    btnCloseDrawer: $('#btnCloseDrawer'),
    drawer: $('#infoDrawer'),
    paramDrawer: $('#paramDrawer'),
    paramClose: $('#paramClose'),
    paramTargetName: $('#paramTargetName'),
    paramSpeed: $('#paramSpeed'),
    paramAltitude: $('#paramAltitude'),
    paramGimbal: $('#paramGimbal'),
    paramReturnBattery: $('#paramReturnBattery'),
    paramDetectRadius: $('#paramDetectRadius'),
    paramSimSpeed: $('#paramSimSpeed'),
    paramSpeedOut: $('#paramSpeedOut'),
    paramAltitudeOut: $('#paramAltitudeOut'),
    paramGimbalOut: $('#paramGimbalOut'),
    paramReturnBatteryOut: $('#paramReturnBatteryOut'),
    paramDetectRadiusOut: $('#paramDetectRadiusOut'),
    paramSimSpeedOut: $('#paramSimSpeedOut'),
    paramReset: $('#paramReset'),
    btnShuffleEvents: $('#btnShuffleEvents'),
    drawerBackdrop: $('#drawerBackdrop'),
    photoViewer: $('#photoViewer'),
    photoBackdrop: $('#photoBackdrop'),
    photoClose: $('#photoClose'),
    photoPrev: $('#photoPrev'),
    photoNext: $('#photoNext'),
    photoMain: $('#photoMain'),
    photoMainLabel: $('#photoMainLabel'),
    photoMainNote: $('#photoMainNote'),
    photoTitle: $('#photoTitle'),
    photoSubtitle: $('#photoSubtitle'),
    photoThumbs: $('#photoThumbs'),
    photoMeta: $('#photoMeta'),
    statDrones: $('#statDrones'),
    statDistance: $('#statDistance'),
    statEvents: $('#statEvents'),
    statPending: $('#statPending'),
    routeSummary: $('#routeSummary'),
    routeList: $('#routeList'),
    btnExport: $('#btnExport'),
    layerToggle: $('#layerToggle'),
    commandBar: $('#commandBar'),
    cmdStatus: $('#cmdStatus'),
    btnStart: $('#btnStart'),
    btnToggleLabel: $('#btnToggleLabel'),
    btnStartText: $('#btnStartText'),
    btnEStop: $('#btnEStop'),
    btnEStopText: $('#btnEStopText'),
    btnReturn: $('#btnReturn'),
    btnOverview: $('#btnOverview'),
    btnZoomIn: $('#btnZoomIn'),
    btnZoomOut: $('#btnZoomOut'),
    aiToast: $('#aiToast'),
    droneTabs: $('#droneTabs'),
    telemetry: $('#telemetry'),
    eventSummary: $('#eventSummary'),
    eventFeed: $('#eventFeed'),
    logText: $('#logText'),
    sourceList: $('#sourceList')
  };

  // ── Small helpers ──────────────────────────────────────
  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const rad = (d) => d * Math.PI / 180;
  const hexRgb = (hex) => {
    const h = String(hex).replace('#', '');
    const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return `${parseInt(v.slice(0, 2), 16)}, ${parseInt(v.slice(2, 4), 16)}, ${parseInt(v.slice(4, 6), 16)}`;
  };
  const clockTime = (d = new Date()) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  const shortTime = (ts) => {
    const d = new Date(ts);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const randFloat = (min, max) => Math.random() * (max - min) + min;
  const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffleArray = (list) => {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const nextEventId = () => {
    eventSerial += 1;
    return `EV-${String(eventSerial).padStart(3, '0')}`;
  };
  const eventPhotos = () => PHOTO_LIST;

  function haversine(a, b) {
    // a, b: [lat, lng]
    const dLat = rad(b[0] - a[0]);
    const dLng = rad(b[1] - a[1]);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R_EARTH * Math.asin(Math.sqrt(x));
  }

  function bearing(a, b) {
    const lat1 = rad(a[0]), lat2 = rad(b[0]);
    const dLng = rad(b[1] - a[1]);
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function locate(route, distM) {
    const cum = route.cumM;
    const clamped = Math.max(0, Math.min(route.lengthM, distM));
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2);
      if (cum[mid] <= clamped) lo = mid;
      else hi = mid - 1;
    }
    const next = Math.min(lo + 1, route.points.length - 1);
    const a = route.points[lo];
    const b = route.points[next];
    const segLen = Math.max(1e-6, cum[next] - cum[lo]);
    const t = Math.max(0, Math.min(1, (clamped - cum[lo]) / segLen));
    const lat = a[0] + (b[0] - a[0]) * t;
    const lng = a[1] + (b[1] - a[1]) * t;
    return { lat, lng, heading: bearing(a, b) };
  }

  function addLog(text) {
    const time = clockTime();
    dom.logText.innerHTML = `<b>${time}</b> · ${esc(text)}`;
  }

  function showToast(text) {
    dom.aiToast.textContent = text;
    dom.aiToast.classList.add('show');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => dom.aiToast.classList.remove('show'), 2800);
  }

  // ── Prepare data ───────────────────────────────────────
  function prepareData() {
    for (const route of DATA.routes) {
      route.cumM = [0];
      for (let i = 1; i < route.points.length; i += 1) {
        route.cumM.push(route.cumM[i - 1] + haversine(route.points[i - 1], route.points[i]));
      }
      route.lengthM = route.cumM[route.cumM.length - 1];
      state.routesById.set(route.id, route);
    }
    for (const drone of DATA.drones) {
      const route = state.routesById.get(drone.routeId);
      if (!route) continue;
      const rt = {
        ...drone,
        route,
        progressM: 0,
        direction: 1,
        status: 'patrol',
        holdUntil: 0,
        flightM: 0,
        flightSec: 0,
        gimbal: -32,
        defaultSpeed: drone.speed,
        defaultAltitude: drone.altitude,
        defaultGimbal: -32,
        order: state.drones.size,
        current: locate(route, 0),
        marker: null
      };
      rt.current.heading = (rt.current.heading + 0) % 360;
      state.drones.set(drone.id, rt);
    }
  }

  // ── Map ────────────────────────────────────────────────
  function initMap() {
    map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      minZoom: 8,
      maxZoom: 17,
      zoomSnap: 0.5,
      preferCanvas: false
    }).setView(DATA.meta.center || [38.0, 102.75], DATA.meta.zoom || 9);

    map.createPane('labels');
    map.getPane('labels').style.zIndex = 350;
    map.getPane('labels').style.pointerEvents = 'none';

    satelliteLayer = L.tileLayer(DATA.meta.tiles.satellite, {
      minZoom: 8, maxZoom: 17, maxNativeZoom: 18,
      className: 'base-tiles'
    });
    streetLayer = L.tileLayer(DATA.meta.tiles.street, {
      minZoom: 8, maxZoom: 17, maxNativeZoom: 18,
      className: 'base-tiles'
    });
    labelsLayer = L.tileLayer(DATA.meta.tiles.labels, {
      minZoom: 8, maxZoom: 17, maxNativeZoom: 18,
      pane: 'labels', opacity: 0.9
    });

    satelliteLayer.addTo(map);
    labelsLayer.addTo(map);

    satelliteLayer.once('load', hideMapLoading);
    setTimeout(hideMapLoading, 2400);

    map.on('resize', () => setTimeout(() => map.invalidateSize(), 150));

    L.geoJSON(DATA.boundary, {
      interactive: false,
      style: {
        color: '#63b8c8',
        weight: 1,
        opacity: 0.42,
        fillColor: '#2fe4d4',
        fillOpacity: 0.012,
        dashArray: '3 7'
      }
    }).addTo(map);

    // 区县名称
    for (const district of DATA.districts) {
      if (!district.center) continue;
      const marker = L.marker([district.center[1], district.center[0]], {
        icon: L.divIcon({
          className: 'district-label-marker',
          html: `<span>${esc(district.name)}</span>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: -400
      }).addTo(map);
      marker.getElement()?.classList.add('district-label-marker');
    }

    map.on('click', () => {
      // 点击空白地图时收起事件高亮，保留当前选中无人机
      if (state.activeEventId) setActiveEvent(null);
    });

    state.mapReady = true;
  }

  function hideMapLoading() {
    dom.mapLoading.classList.add('is-hidden');
  }

  function setBaseLayer(mode) {
    if (mode === state.baseLayer) return;
    state.baseLayer = mode;
    map.removeLayer(mode === 'satellite' ? streetLayer : satelliteLayer);
    (mode === 'satellite' ? satelliteLayer : streetLayer).addTo(map);
    labelsLayer.bringToFront?.();
    dom.mapStage.classList.toggle('is-street', mode === 'street');
    $$('#layerToggle button').forEach((btn) => btn.classList.toggle('active', btn.dataset.layer === mode));
  }

  function fitAll(fly = true) {
    const bounds = L.latLngBounds(DATA.routes.flatMap((route) => route.points));
    if (fly) {
      map.flyToBounds(bounds, { paddingTopLeft: [26, 74], paddingBottomRight: [42, 58], duration: 0.7, maxZoom: 10 });
    } else {
      map.fitBounds(bounds, { paddingTopLeft: [26, 74], paddingBottomRight: [42, 58], animate: false });
    }
  }

  // ── Routes & labels ────────────────────────────────────
  function initRoutes() {
    for (const route of DATA.routes) {
      const baseOpacity = route.active ? 0.82 : 0.46;
      const casing = L.polyline(route.points, {
        color: '#021017', weight: 9, opacity: route.active ? 0.56 : 0.38,
        interactive: false, lineCap: 'round', lineJoin: 'round'
      }).addTo(map);
      const line = L.polyline(route.points, {
        color: route.color,
        weight: 2.4,
        opacity: baseOpacity,
        dashArray: route.active ? null : '5 7',
        interactive: false,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);
      route._casing = casing;
      route._line = line;

      // 河段名称浮标
      const labelAt = locate(route, route.lengthM * 0.54);
      L.marker([labelAt.lat, labelAt.lng], {
        icon: L.divIcon({
          className: 'river-label-marker',
          html: `<span>${esc(route.name)}<em>${esc(route.subtitle)}</em></span>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: -250
      }).addTo(map);
    }
  }

  function buildRouteList() {
    dom.routeList.innerHTML = '';
    for (const route of DATA.routes) {
      const drone = DATA.drones.find((d) => d.routeId === route.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'route-item';
      btn.dataset.routeId = route.id;
      btn.style.setProperty('--c', route.color);
      btn.innerHTML = `
        <span class="route-dot"></span>
        <span class="route-info">
          <span class="route-name">${esc(route.name)}<em>${esc(route.subtitle)}</em></span>
          <span class="route-meta">${drone ? `${esc(drone.callsign)} · ${route.lengthKm.toFixed(1)} km · ${route.waypoints} 航点` : `备选航线 · ${route.lengthKm.toFixed(1)} km`}</span>
        </span>
        <span class="route-status ${drone ? 'st-patrol' : 'st-reserve'}">${drone ? '巡航中' : '备选'}</span>
        <span class="route-progress"><i></i></span>
      `;
      btn.addEventListener('click', () => selectRoute(route.id, true));
      dom.routeList.appendChild(btn);
      route._el = btn;
      route._statusEl = $('.route-status', btn);
      route._progressEl = $('.route-progress i', btn);
    }
  }

  function selectRoute(routeId, fly = false) {
    const route = state.routesById.get(routeId);
    if (!route) return;
    state.selectedRouteId = routeId;
    const rt = Array.from(state.drones.values()).find((d) => d.routeId === routeId);
    if (rt) {
      state.selectedDroneId = rt.id;
      updateDroneTabs();
      updateTelemetry();
      updateMarkerSelection();
    } else if (fly) {
      showToast('该河段为备选航线，尚未分配无人机');
      addLog(`备选航线：${route.name} ${route.subtitle}`);
    }
    updateRouteSelection();
    if (fly) {
      map.flyToBounds(L.latLngBounds(route.points), {
        paddingTopLeft: [30, 78], paddingBottomRight: [36, 48], duration: 0.8, maxZoom: 11.5
      });
    }
  }

  function updateRouteSelection() {
    for (const route of DATA.routes) {
      const selected = route.id === state.selectedRouteId;
      const active = route.active;
      route._line?.setStyle({
        color: route.color,
        weight: selected ? 4.2 : 2.4,
        opacity: selected ? 1 : (active ? 0.82 : 0.46),
        dashArray: selected || active ? null : '5 7'
      });
      route._casing?.setStyle({
        weight: selected ? 13 : 9,
        opacity: selected ? 0.74 : (active ? 0.56 : 0.38)
      });
      if (selected) route._line?.bringToFront?.();
      route._el?.classList.toggle('is-selected', selected);
    }
  }

  // ── Drones ─────────────────────────────────────────────
  function droneIcon(rt) {
    return L.divIcon({
      className: 'uav-marker',
      iconSize: [56, 56],
      iconAnchor: [28, 28],
      html: `
        <div class="uav" style="--uav-color:${rt.color};--heading:${rt.current.heading}deg">
          <span class="uav-ring"></span>
          <span class="uav-body">
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <g stroke="currentColor" stroke-width="1.45" stroke-linecap="round">
                <path d="M20 20 11 11M20 20l9-9M20 20l-9 9M20 20l9 9"/>
                <circle cx="9.5" cy="9.5" r="4.2"/>
                <circle cx="30.5" cy="9.5" r="4.2"/>
                <circle cx="9.5" cy="30.5" r="4.2"/>
                <circle cx="30.5" cy="30.5" r="4.2"/>
              </g>
              <circle cx="20" cy="20" r="4.4" fill="currentColor"/>
              <path d="M16.5 20h7M20 16.5v7" stroke="#061018" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
          </span>
          <span class="uav-tag">${esc(rt.callsign)}</span>
        </div>
      `
    });
  }

  function initDrones() {
    for (const rt of state.drones.values()) {
      const marker = L.marker([rt.current.lat, rt.current.lng], {
        icon: droneIcon(rt),
        keyboard: false,
        zIndexOffset: rt.id === state.selectedDroneId ? 1200 : 1000
      }).addTo(map);
      marker.on('click', () => selectDrone(rt.id, false));
      rt.marker = marker;
    }
    updateMarkerSelection();
  }

  function updateDroneMarker(rt, now = performance.now()) {
    if (!rt.marker) return;
    const { lat, lng, heading } = rt.current;
    rt.marker.setLatLng([lat, lng]);
    const root = rt.marker.getElement()?.querySelector('.uav');
    if (!root) return;
    root.style.setProperty('--heading', `${heading.toFixed(1)}deg`);
    root.classList.toggle('is-selected', rt.id === state.selectedDroneId);
    root.classList.toggle('is-scanning', rt.holdUntil > now);
    root.classList.toggle('is-returning', rt.status === 'returning' && rt.holdUntil <= now);
    root.classList.toggle('is-standby', rt.status === 'standby');
    root.classList.toggle('is-paused', state.paused && rt.status !== 'standby');
    root.classList.toggle('is-estop', state.emergencyStop && rt.status !== 'standby');
  }

  function updateMarkerSelection() {
    for (const rt of state.drones.values()) {
      rt.marker?.setZIndexOffset(rt.id === state.selectedDroneId ? 1200 : 1000);
      const root = rt.marker?.getElement()?.querySelector('.uav');
      root?.classList.toggle('is-selected', rt.id === state.selectedDroneId);
    }
  }

  function buildDroneTabs() {
    dom.droneTabs.innerHTML = '';
    for (const drone of DATA.drones) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drone-tab';
      btn.dataset.droneId = drone.id;
      btn.title = `${drone.callsign} · ${drone.model}`;
      btn.style.setProperty('--c', drone.color);
      btn.style.setProperty('--c-rgb', hexRgb(drone.color));
      btn.innerHTML = `<strong>${esc(drone.callsign)}</strong><span>${drone.battery}%</span>`;
      btn.addEventListener('click', () => selectDrone(drone.id, true));
      dom.droneTabs.appendChild(btn);
      drone._tab = btn;
      drone._batteryEl = $('span', btn);
    }
    updateDroneTabs();
  }

  function updateDroneTabs() {
    for (const drone of DATA.drones) {
      const rt = state.drones.get(drone.id);
      if (!rt || !drone._tab) continue;
      drone._tab.classList.toggle('is-selected', drone.id === state.selectedDroneId);
      if (drone._batteryEl) drone._batteryEl.textContent = `${Math.round(rt.battery)}%`;
    }
  }

  function selectDrone(droneId, fly = false) {
    const rt = state.drones.get(droneId);
    if (!rt) return;
    state.selectedDroneId = droneId;
    state.selectedRouteId = rt.routeId;
    updateDroneTabs();
    updateTelemetry();
    updateMarkerSelection();
    updateRouteSelection();
    updateParamUI();
    if (fly) {
      map.flyTo([rt.current.lat, rt.current.lng], Math.max(map.getZoom(), 10), { duration: 0.65 });
    }
  }

  // ── Telemetry ──────────────────────────────────────────
  function initTelemetry() {
    dom.telemetry.innerHTML = `
      <div class="tele-head">
        <div>
          <h3 class="tele-name" id="teleName">--</h3>
          <div class="tele-model" id="teleModel">--</div>
        </div>
        <span class="tele-status" id="teleStatus">巡航中</span>
      </div>
      <div class="tele-main">
        <div class="battery-ring" id="batteryRing" style="--p:90">
          <div><strong id="teleBattery">--</strong><span>电量</span></div>
        </div>
        <div class="tele-metrics">
          <div class="tele-metric"><span>高度</span><strong><span id="teleAlt">--</span><small>m</small></strong></div>
          <div class="tele-metric"><span>地速</span><strong><span id="teleSpeed">--</span><small>m/s</small></strong></div>
          <div class="tele-metric"><span>图传</span><strong><span id="teleLink">--</span><small>%</small></strong></div>
          <div class="tele-metric"><span>卫星</span><strong><span id="teleSats">21</span><small>颗</small></strong></div>
          <div class="tele-metric"><span>云台</span><strong><span id="teleGimbal">-32</span><small>°</small></strong></div>
          <div class="tele-metric"><span>风速</span><strong><span id="teleWind">--</span><small>m/s</small></strong></div>
        </div>
      </div>
      <div class="tele-route"><span>当前航线</span><strong id="teleRoute">--</strong></div>
      <div class="tele-progress"><i id="teleProgress"></i></div>
      <div class="tele-progress-row"><span id="teleProgressText">航程 0%</span><span id="teleDemoSpeed">演示倍速 ×${state.settings.simSpeed}</span></div>
    `;
    dom.teleName = $('#teleName');
    dom.teleModel = $('#teleModel');
    dom.teleStatus = $('#teleStatus');
    dom.batteryRing = $('#batteryRing');
    dom.teleBattery = $('#teleBattery');
    dom.teleAlt = $('#teleAlt');
    dom.teleSpeed = $('#teleSpeed');
    dom.teleLink = $('#teleLink');
    dom.teleSats = $('#teleSats');
    dom.teleGimbal = $('#teleGimbal');
    dom.teleWind = $('#teleWind');
    dom.teleRoute = $('#teleRoute');
    dom.teleProgress = $('#teleProgress');
    dom.teleProgressText = $('#teleProgressText');
    dom.teleDemoSpeed = $('#teleDemoSpeed');
  }

  function updateTelemetry(now = performance.now()) {
    const rt = state.drones.get(state.selectedDroneId);
    if (!rt || !dom.teleName) return;
    const p = rt.route.lengthM ? Math.max(0, Math.min(1, rt.progressM / rt.route.lengthM)) : 0;
    const holding = rt.holdUntil > now;
    const estop = state.emergencyStop;
    const paused = state.paused;
    const jitter = (offset) => Math.sin(now / 1300 + rt.order + offset);
    const status = estop ? '急停' : paused ? '已暂停' : holding ? 'AI 识别中' : rt.status === 'returning' ? '返航中' : rt.status === 'standby' ? '待命' : (rt.direction < 0 ? '返程巡检' : '巡航中');
    const statusClass = estop ? 'is-estop' : paused ? 'is-paused' : holding ? 'is-scanning' : rt.status === 'returning' ? 'is-returning' : rt.status === 'standby' ? 'is-standby' : '';
    const battery = Math.max(0, Math.min(100, Math.round(rt.battery)));

    dom.telemetry.style.setProperty('--uav-color', rt.color);
    dom.telemetry.classList.toggle('is-estop', estop);
    dom.telemetry.classList.toggle('is-paused', paused);
    dom.teleName.textContent = `${rt.callsign} · ${rt.id}`;
    dom.teleModel.textContent = rt.model;
    dom.teleStatus.textContent = status;
    dom.teleStatus.className = `tele-status ${statusClass}`;
    dom.teleBattery.textContent = `${battery}%`;
    dom.batteryRing.style.setProperty('--p', battery);
    dom.teleAlt.textContent = Math.round(rt.altitude + jitter(0.3) * 2);
    dom.teleSpeed.textContent = estop || paused || holding || rt.status === 'standby' ? '0.0' : (rt.speed + jitter(1.1) * 0.35).toFixed(1);
    dom.teleLink.textContent = Math.round(rt.signal + jitter(2.1) * 4);
    dom.teleSats.textContent = '21';
    dom.teleGimbal.textContent = rt.status === 'standby' ? '0' : String(Math.round(rt.gimbal));
    dom.teleWind.textContent = state.weather ? state.weather.wind.toFixed(1) : '--';
    dom.teleRoute.textContent = `${rt.route.name} · ${rt.route.subtitle}`;
    dom.teleProgress.style.width = `${(p * 100).toFixed(1)}%`;
    dom.teleProgressText.textContent = `航程 ${Math.round(p * 100)}%`;
    dom.teleDemoSpeed.textContent = `演示倍速 ×${state.settings.simSpeed}`;
  }

  // ── Events ─────────────────────────────────────────────
  function popupPhotosHtml(ev) {
    return `
      <div class="popup-photos">
        ${eventPhotos().map((photo, index) => `
          <button class="popup-photo" type="button" data-open-photo="${esc(ev.id)}" data-photo-index="${index}" title="查看${photo.label}">
            <img src="${photo.src}" alt="${esc(photo.alt)}">
            <span>${photo.label}</span>
          </button>
        `).join('')}
      </div>
      <div class="popup-photos-hint">点击照片查看大图</div>
    `;
  }

  function eventPopupHtml(ev) {
    const cat = CATEGORY[ev.category] || CATEGORY.bank;
    const route = state.routesById.get(ev.routeId);
    return `
      <div class="popup-event" style="--event-color:${cat.color}">
        <div class="popup-kicker">AI EVENT · ${esc(ev.id)}</div>
        <div class="popup-title">${esc(ev.title)}</div>
        <div class="popup-row"><span>置信度</span><b>${ev.confidence}%</b></div>
        <div class="popup-row"><span>河段</span><b>${esc(route ? route.name : '')}</b></div>
        <div class="popup-row"><span>时间</span><b>${shortTime(ev.ts || Date.now())}</b></div>
        <div class="popup-row"><span>无人机</span><b>${esc(ev.droneId || '--')}</b></div>
        <div class="popup-note">${esc(ev.note || '')}</div>
        ${popupPhotosHtml(ev)}
        <span class="popup-pill ${ev.status}">${STATUS_LABEL[ev.status] || '待核实'}</span>
      </div>
    `;
  }

  function createEventMarker(ev) {
    const cat = CATEGORY[ev.category] || CATEGORY.bank;
    const marker = L.marker([ev.lat, ev.lng], {
      icon: L.divIcon({
        className: 'event-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div class="event-pin ${ev.status}" style="--event-color:${cat.color};--event-rgb:${hexRgb(cat.color)}">${cat.icon}</div>`
      }),
      zIndexOffset: 900,
      keyboard: false
    }).addTo(map);
    marker.bindPopup(eventPopupHtml(ev), { maxWidth: 300, offset: [0, -8], className: 'event-popup' });
    marker.on('click', () => {
      setActiveEvent(ev.id);
    });
    ev._marker = marker;
  }

  function eventCardHtml(ev) {
    const cat = CATEGORY[ev.category] || CATEGORY.bank;
    const route = state.routesById.get(ev.routeId);
    return `
      <div class="event-card" role="button" tabindex="0" data-event-id="${esc(ev.id)}" style="--event-color:${cat.color};--event-rgb:${hexRgb(cat.color)}">
        <span class="event-icon">${cat.icon}</span>
        <span class="event-main">
          <span class="event-title-row">
            <span class="event-title">${esc(ev.title)}</span>
            <span class="event-conf">${ev.confidence}%</span>
          </span>
          <span class="event-meta">
            <span class="event-status ${ev.status}">${STATUS_LABEL[ev.status] || '待核实'}</span>
            <span class="event-route">${esc(route ? route.name : '')}</span>
            <span>${shortTime(ev.ts || Date.now())}</span>
            ${ev.droneId ? `<span class="event-drone">${esc(ev.droneId)}</span>` : ''}
          </span>
        </span>
        <button class="event-photo-btn" type="button" data-open-photo="${esc(ev.id)}" data-photo-index="0" title="查看无人机拍摄的问题照片" aria-label="查看${esc(ev.title)}的问题照片">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 5.2h2.2l1-1.5h3.2l1 1.5h2.2v7.2H2.2z"/><circle cx="8" cy="8.8" r="2.1"/></svg>
          照片
        </button>
      </div>
    `;
  }

  function renderEventFeed() {
    const sorted = [...state.events].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    dom.eventFeed.innerHTML = sorted.map(eventCardHtml).join('');
    updateStats();
  }

  function addEventCard(ev, isNew = false) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = eventCardHtml(ev).trim();
    const card = wrapper.firstElementChild;
    if (isNew) card.classList.add('is-new');
    dom.eventFeed.prepend(card);
    // 保留最近的 16 条
    while (dom.eventFeed.children.length > 16) {
      dom.eventFeed.lastElementChild.remove();
    }
    updateStats();
  }

  function registerEvent(ev, dynamic = false, droneId = null) {
    if (ev.detected) return;
    ev.detected = true;
    ev.ts = dynamic ? Date.now() : Date.now() - (ev.minutesAgo || 0) * 60000;
    ev.status = ev.status || 'pending';
    ev.droneId = droneId || ev.droneId || DATA.drones.find((d) => d.routeId === ev.routeId)?.id || '';
    state.events.push(ev);
    createEventMarker(ev);
    if (dynamic) addEventCard(ev, true);
  }

  function generateEvents() {
    // 清除旧事件、旧标记和旧动态事件
    for (const ev of state.events) ev._marker?.remove();
    if (map) map.closePopup();
    closePhotoViewer();
    state.events = [];
    state.dynamicEvents = [];
    state.activeEventId = null;
    dom.eventFeed.innerHTML = '';

    // 每次生成都重新随机：数量、位置、类型、状态、置信度、时间、ID 都不同
    eventSerial = randInt(100, 900);
    const activeRoutes = DATA.routes.filter((route) => route.active);
    const occupied = new Map();
    const usedTitles = new Set();

    const pickTemplate = () => {
      const pool = ISSUE_TEMPLATES.filter((tpl) => !usedTitles.has(tpl.title));
      const tpl = pickRandom(pool.length ? pool : ISSUE_TEMPLATES);
      usedTitles.add(tpl.title);
      return tpl;
    };

    const pickFraction = (routeId, min, max) => {
      let fraction = randFloat(min, max);
      for (let i = 0; i < 24; i += 1) {
        const used = occupied.get(routeId) || [];
        if (!used.some((f) => Math.abs(f - fraction) < 0.075)) break;
        fraction = randFloat(min, max);
      }
      const list = occupied.get(routeId) || [];
      list.push(fraction);
      occupied.set(routeId, list);
      return fraction;
    };

    const makeIssue = (routeId, fraction, preDetected, status, minutesAgo) => {
      const tpl = pickTemplate();
      const route = state.routesById.get(routeId);
      const point = locate(route, route.lengthM * fraction);
      return {
        id: nextEventId(),
        routeId,
        fraction,
        lat: point.lat,
        lng: point.lng,
        title: tpl.title,
        category: tpl.category,
        note: tpl.note,
        confidence: randInt(78, 97),
        status,
        minutesAgo,
        preDetected,
        detected: false
      };
    };

    // 每条执行中的河段至少 1 个问题，再随机追加 0-2 个
    const initial = [];
    for (const route of activeRoutes) {
      initial.push(makeIssue(route.id, pickFraction(route.id, 0.06, 0.82), true, 'pending', randInt(2, 48)));
    }
    const extraCount = randInt(0, 2);
    for (let i = 0; i < extraCount; i += 1) {
      const route = pickRandom(activeRoutes);
      initial.push(makeIssue(route.id, pickFraction(route.id, 0.12, 0.9), true, 'pending', randInt(2, 48)));
    }

    // 随机状态：至少 2 条待核实；其余随机已派单/已处置
    const total = initial.length;
    const pendingCount = randInt(2, Math.min(4, total));
    const remaining = total - pendingCount;
    const assignedCount = Math.min(remaining, randInt(1, Math.max(1, Math.min(2, remaining))));
    const statuses = shuffleArray([
      ...Array(pendingCount).fill('pending'),
      ...Array(assignedCount).fill('assigned'),
      ...Array(remaining - assignedCount).fill('resolved')
    ]);
    initial.forEach((ev, index) => {
      ev.status = statuses[index];
    });
    for (const ev of initial) registerEvent(ev, false);

    // 动态事件：不会被预置到列表，无人机经过时触发；全部为“待核实”
    const dynamicCount = randInt(4, 6);
    for (let i = 0; i < dynamicCount; i += 1) {
      const route = pickRandom(activeRoutes);
      state.dynamicEvents.push(makeIssue(route.id, pickFraction(route.id, 0.3, 0.9), false, 'pending', 0));
    }

    renderEventFeed();
    updateRouteUI();
  }

  function initEvents() {
    generateEvents();
  }

  function shuffleEvents() {
    generateEvents();
    const pending = state.events.filter((ev) => ev.status === 'pending').length;
    addLog(`已随机生成 ${state.events.length} 条问题（待核实 ${pending} 条）`);
    showToast('已随机生成新一批问题');
  }

  function setActiveEvent(id) {
    state.activeEventId = id;
    for (const ev of state.events) {
      const isActive = ev.id === id;
      ev._marker?.getElement()?.querySelector('.event-pin')?.classList.toggle('is-active', isActive);
      const card = dom.eventFeed.querySelector(`[data-event-id="${CSS.escape(ev.id)}"]`);
      card?.classList.toggle('is-active', isActive);
    }
  }

  function detectEvent(ev, rt, now) {
    if (ev.detected) return;
    ev.detected = true;
    ev.ts = Date.now();
    ev.status = 'pending';
    ev.droneId = rt.id;
    state.events.push(ev);
    createEventMarker(ev);
    addEventCard(ev, true);
    rt.holdUntil = now + HOLD_MS;
    const cat = CATEGORY[ev.category] || CATEGORY.bank;
    addLog(`AI 识别：${ev.title}（${cat.label}，${ev.confidence}%）· ${rt.callsign}`);
    showToast(`AI 识别：${ev.title} · ${ev.confidence}% · ${rt.route.name}`);
  }

  function updateStats() {
    const events = state.events;
    const pending = events.filter((e) => e.status === 'pending').length;
    const flightKm = Array.from(state.drones.values()).reduce((sum, rt) => sum + rt.flightM, 0) / 1000;
    dom.statEvents.textContent = String(events.length);
    dom.statPending.textContent = String(pending);
    dom.statDistance.textContent = (BASE_KM + flightKm).toFixed(1);
    dom.eventSummary.textContent = `${events.length} 条`;
    dom.statDrones.textContent = String(Array.from(state.drones.values()).filter((rt) => rt.status !== 'offline').length);
  }

  // ── Photo viewer ───────────────────────────────────────
  function renderPhotoViewer() {
    if (!state.photoEventId) return;
    const ev = state.events.find((item) => item.id === state.photoEventId);
    if (!ev) return;
    const photos = eventPhotos(ev);
    const index = Math.max(0, Math.min(photos.length - 1, state.photoIndex || 0));
    state.photoIndex = index;
    const photo = photos[index];
    const cat = CATEGORY[ev.category] || CATEGORY.bank;
    const route = state.routesById.get(ev.routeId);
    dom.photoMain.src = photo.src;
    dom.photoMain.alt = photo.alt;
    dom.photoMainLabel.textContent = photo.label;
    dom.photoMainNote.textContent = `${STATUS_LABEL[ev.status] || '待核实'} · AI 识别线索 · 需人工复核`;
    dom.photoTitle.textContent = ev.title;
    dom.photoSubtitle.textContent = `${ev.id} · ${route ? route.name : ''} · ${ev.droneId || '--'} · ${shortTime(ev.ts || Date.now())} · 置信度 ${ev.confidence}%`;
    dom.photoThumbs.innerHTML = photos.map((item, i) => `
      <button class="photo-thumb ${i === index ? 'is-active' : ''}" type="button" data-photo-thumb="${i}" title="${item.label}" aria-label="查看${item.label}">
        <img src="${item.src}" alt="${esc(item.alt)}">
        <span>${item.label}</span>
      </button>
    `).join('');
    dom.photoMeta.innerHTML = `
      <div class="photo-meta-kicker">${esc(ev.id)} · ${esc(cat.label)}</div>
      <div><b>${esc(ev.title)}</b></div>
      <div>${esc(route ? route.name : '')} · ${esc(ev.droneId || '--')} · ${shortTime(ev.ts || Date.now())}</div>
      <div>状态：${esc(STATUS_LABEL[ev.status] || '待核实')} · 置信度 ${ev.confidence}%</div>
    `;
  }

  function openPhotoViewer(eventId, index = 0) {
    const ev = state.events.find((item) => item.id === eventId);
    if (!ev) return;
    closeDrawers();
    state.photoReturnFocus = document.activeElement;
    state.photoEventId = eventId;
    state.photoIndex = Math.max(0, Math.min(eventPhotos(ev).length - 1, Number(index) || 0));
    renderPhotoViewer();
    dom.photoViewer.classList.add('open');
    dom.photoViewer.setAttribute('aria-hidden', 'false');
    setTimeout(() => dom.photoClose.focus(), 60);
  }

  function closePhotoViewer() {
    if (!dom.photoViewer) return;
    const wasOpen = dom.photoViewer.classList.contains('open');
    dom.photoViewer.classList.remove('open');
    dom.photoViewer.setAttribute('aria-hidden', 'true');
    state.photoEventId = null;
    state.photoIndex = 0;
    if (wasOpen && state.photoReturnFocus && document.contains(state.photoReturnFocus)) {
      state.photoReturnFocus.focus?.();
    }
    state.photoReturnFocus = null;
  }

  function stepPhoto(delta) {
    if (!state.photoEventId) return;
    const ev = state.events.find((item) => item.id === state.photoEventId);
    if (!ev) return;
    const photos = eventPhotos(ev);
    state.photoIndex = (state.photoIndex + delta + photos.length) % photos.length;
    renderPhotoViewer();
  }

  function focusEvent(eventId) {
    const ev = state.events.find((item) => item.id === eventId);
    if (!ev) return;
    setActiveEvent(ev.id);
    map.flyTo([ev.lat, ev.lng], Math.max(map.getZoom(), 11), { duration: 0.8 });
    if (ev._marker) {
      setTimeout(() => ev._marker.openPopup(), 420);
    }
  }

  // ── Route UI / run controls ────────────────────────────
  function updateRouteUI(now = performance.now()) {
    let activeCount = 0;
    for (const route of DATA.routes) {
      const rt = Array.from(state.drones.values()).find((d) => d.routeId === route.id);
      if (!rt) {
        if (route._statusEl) {
          route._statusEl.textContent = '备选';
          route._statusEl.className = 'route-status st-reserve';
        }
        if (route._progressEl) route._progressEl.style.width = '0%';
        continue;
      }
      let text = '巡航中';
      let cls = 'st-patrol';
      if (state.emergencyStop) {
        if (rt.status === 'standby') {
          text = '待命';
          cls = 'st-standby';
        } else {
          text = '急停';
          cls = 'st-estop';
        }
      } else if (state.paused) {
        if (rt.status === 'standby') {
          text = '待命';
          cls = 'st-standby';
        } else {
          text = '暂停';
          cls = 'st-paused';
        }
      } else if (rt.holdUntil > now) {
        text = 'AI 识别中';
      } else if (rt.status === 'returning') {
        text = '返航中';
        cls = 'st-return';
      } else if (rt.status === 'standby') {
        text = '待命';
        cls = 'st-standby';
      } else if (rt.direction < 0) {
        text = '返程中';
      }
      if (state.running && !state.emergencyStop && !state.paused && rt.status === 'patrol') activeCount += 1;
      if (route._statusEl) {
        route._statusEl.textContent = text;
        route._statusEl.className = `route-status ${cls}`;
      }
      const p = rt.route.lengthM ? Math.max(0, Math.min(1, rt.progressM / rt.route.lengthM)) : 0;
      if (route._progressEl) route._progressEl.style.width = `${(p * 100).toFixed(1)}%`;
    }
    const reserve = DATA.routes.filter((r) => !r.active).length;
    dom.routeSummary.textContent = `${activeCount} 条执行中${reserve ? ` · ${reserve} 条备选` : ''}`;
  }

  function updateRunUI() {
    const rts = Array.from(state.drones.values());
    const allStandby = rts.every((rt) => rt.status === 'standby');
    const anyReturning = rts.some((rt) => rt.status === 'returning');
    const moving = state.running && rts.some((rt) => rt.status !== 'standby');
    const activePatrol = state.running && !state.emergencyStop && !state.paused && !allStandby;
    let text = '自动巡检运行中';
    let cls = '';
    if (state.emergencyStop) {
      text = '急停已触发';
      cls = 'is-estop';
    } else if (state.paused) {
      text = '自动巡检已暂停';
      cls = 'is-paused';
    } else if (allStandby) {
      text = '编队待命';
      cls = 'is-standby';
    } else if (anyReturning) {
      text = '无人机返航中';
      cls = 'is-returning';
    }
    dom.runText.textContent = text;
    dom.runPill.className = `status-pill ${cls}`;
    dom.cmdStatus.textContent = text;
    dom.commandBar.classList.toggle('is-estop', state.emergencyStop);
    dom.commandBar.classList.toggle('is-paused', state.paused);
    dom.btnStart.classList.toggle('is-running', activePatrol);
    dom.btnToggleLabel.textContent = activePatrol ? '暂停巡检' : '开启自动巡检';
    dom.btnStartText.textContent = activePatrol ? '运行中' : (state.emergencyStop ? '待恢复' : state.paused ? '已暂停' : '可启动');
    dom.btnEStop.disabled = !moving;
    dom.btnEStop.classList.toggle('is-active', state.emergencyStop);
    dom.btnEStopText.textContent = state.emergencyStop ? '急停中' : '急停';
    dom.btnReturn.disabled = allStandby;
  }

  function pauseInspection() {
    if (!state.running) return;
    const moving = Array.from(state.drones.values()).some((rt) => rt.status !== 'standby');
    if (!moving) return;
    state.running = false;
    state.paused = true;
    state.emergencyStop = false;
    for (const rt of state.drones.values()) {
      rt.holdUntil = 0;
    }
    addLog('自动巡检已暂停');
    showToast('自动巡检已暂停');
    updateRunUI();
    updateRouteUI();
    updateTelemetry();
    for (const rt of state.drones.values()) updateDroneMarker(rt);
  }

  function startInspection() {
    const rts = Array.from(state.drones.values());
    const allStandby = rts.every((rt) => rt.status === 'standby');
    if (state.running && !state.emergencyStop && !state.paused && !allStandby) return;
    const wasPaused = state.paused;
    state.emergencyStop = false;
    state.paused = false;
    state.running = true;
    for (const rt of state.drones.values()) {
      rt.holdUntil = 0;
      if (rt.status === 'standby') {
        rt.status = 'patrol';
        rt.direction = 1;
        if (rt.progressM >= rt.route.lengthM) rt.progressM = Math.max(0, rt.route.lengthM - 1);
      }
    }
    addLog(wasPaused ? '自动巡检继续' : '自动巡检已开启');
    updateRunUI();
    updateRouteUI();
    updateTelemetry();
    for (const rt of state.drones.values()) updateDroneMarker(rt);
  }

  function toggleInspection() {
    const rts = Array.from(state.drones.values());
    const allStandby = rts.every((rt) => rt.status === 'standby');
    const activePatrol = state.running && !state.emergencyStop && !state.paused && !allStandby;
    if (activePatrol) pauseInspection();
    else startInspection();
  }

  function emergencyStop() {
    if (state.emergencyStop) return;
    const anyMoving = state.running && Array.from(state.drones.values()).some((rt) => rt.status !== 'standby');
    if (!anyMoving) return;
    state.running = false;
    state.emergencyStop = true;
    state.paused = false;
    for (const rt of state.drones.values()) {
      rt.holdUntil = 0;
    }
    addLog('急停触发：全部无人机原地停止');
    showToast('急停已触发');
    updateRunUI();
    updateRouteUI();
    updateTelemetry();
    for (const rt of state.drones.values()) updateDroneMarker(rt);
  }

  function returnAll() {
    let changed = false;
    state.emergencyStop = false;
    state.paused = false;
    for (const rt of state.drones.values()) {
      if (rt.status === 'standby') continue;
      rt.status = 'returning';
      rt.direction = -1;
      rt.holdUntil = 0;
      changed = true;
    }
    state.running = true;
    if (changed) addLog('全部无人机开始返航');
    updateRunUI();
  }

  // ── Simulation loop ────────────────────────────────────
  function checkDetection(rt, now) {
    if (rt.status !== 'patrol' || rt.holdUntil > now) return;
    for (const ev of state.dynamicEvents) {
      if (ev.detected || ev.routeId !== rt.routeId) continue;
      const d = haversine([rt.current.lat, rt.current.lng], [ev.lat, ev.lng]);
      if (d <= state.settings.detectRadius) {
        detectEvent(ev, rt, now);
        break;
      }
    }
  }

  function stepDrone(rt, dt, now) {
    if (rt.status === 'standby') return;
    if (rt.holdUntil > now) return;
    const step = rt.speed * state.settings.simSpeed * dt;
    if (rt.status === 'returning') {
      rt.progressM -= step;
      rt.direction = -1;
      if (rt.progressM <= 0) {
        rt.progressM = 0;
        rt.status = 'standby';
        updateCurrent(rt);
        addLog(`${rt.callsign} 已返航至起点，进入待命`);
        return;
      }
    } else {
      rt.progressM += step * rt.direction;
      if (rt.progressM >= rt.route.lengthM) {
        rt.progressM = rt.route.lengthM;
        rt.direction = -1;
        addLog(`${rt.callsign} 到达 ${rt.route.name} 终点，进入返程巡检`);
      } else if (rt.progressM <= 0) {
        rt.progressM = 0;
        rt.direction = 1;
        addLog(`${rt.callsign} 完成一轮 ${rt.route.name} 巡检`);
      }
    }
    rt.flightM += step;
    rt.flightSec += dt;
    rt.battery = Math.max(18, rt.battery - dt * 0.035);
    updateCurrent(rt);
    checkDetection(rt, now);
    if (rt.battery <= state.settings.batteryReturn && rt.status === 'patrol' && rt.holdUntil <= now) {
      rt.status = 'returning';
      rt.direction = -1;
      updateCurrent(rt);
      addLog(`${rt.callsign} 电量低，自动返航`);
    }
  }

  function updateCurrent(rt) {
    const p = locate(rt.route, rt.progressM);
    p.heading = (p.heading + (rt.direction < 0 ? 180 : 0)) % 360;
    rt.current = p;
  }

  function tick(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const dt = Math.min(0.1, Math.max(0, (now - state.lastFrame) / 1000));
    state.lastFrame = now;

    if (state.running && state.mapReady) {
      for (const rt of state.drones.values()) {
        stepDrone(rt, dt, now);
      }
    }

    for (const rt of state.drones.values()) {
      updateDroneMarker(rt, now);
    }

    if (now - state.lastUi > 160) {
      state.lastUi = now;
      updateTelemetry(now);
      updateRouteUI(now);
      updateRunUI();
      updateDroneTabs();
      updateStats();
    }

    requestAnimationFrame(tick);
  }

  // ── Weather / clock ────────────────────────────────────
  function weatherSvg(code) {
    const head = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
    const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>';
    const cloud = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.6 4.2 4.2 0 0 0 7 18Z"/>';
    if (code === 0 || code === 1) return `<svg ${head}>${sun}</svg>`;
    if (code === 2 || code === 3) return `<svg ${head}>${cloud}</svg>`;
    if (code === 45 || code === 48) return `<svg ${head}>${cloud}<path d="M4 21h16M7 18h10"/></svg>`;
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return `<svg ${head}>${cloud}<path d="M8 21v1M12 20.5v1.5M16 21v1"/></svg>`;
    if ([71, 73, 75].includes(code)) return `<svg ${head}>${cloud}<path d="M8 21v.2M12 20.4v.3M16 21v.2"/></svg>`;
    if ([95, 96, 99].includes(code)) return `<svg ${head}>${cloud}<path d="m12.5 19-2 3h3l-1.5 2.5"/></svg>`;
    return `<svg ${head}>${sun}</svg>`;
  }

  async function loadWeather() {
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=37.9283&longitude=102.638&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=ms&timezone=Asia%2FShanghai';
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error(`weather ${res.status}`);
      const json = await res.json();
      const c = json.current;
      if (!c) throw new Error('weather empty');
      state.weather = {
        temp: Math.round(c.temperature_2m),
        humidity: Math.round(c.relative_humidity_2m),
        wind: Number(c.wind_speed_10m) || 0,
        gust: Number(c.wind_gusts_10m) || 0,
        code: c.weather_code
      };
      const cond = WEATHER[state.weather.code] || '天气变化';
      dom.weatherText.textContent = `${state.weather.temp}°C · ${cond} · 风 ${state.weather.wind.toFixed(1)} m/s`;
      dom.weatherIcon.innerHTML = weatherSvg(state.weather.code);
      dom.weatherPill.title = `Open-Meteo 实时天气 · 武威市 · 湿度 ${state.weather.humidity}% · 阵风 ${state.weather.gust.toFixed(1)} m/s`;
    } catch (error) {
      state.weather = null;
      dom.weatherText.textContent = '天气数据暂不可用';
      dom.weatherIcon.innerHTML = weatherSvg(3);
      dom.weatherPill.title = 'Open-Meteo 天气接口暂不可用';
    }
  }

  function updateClock() {
    const d = new Date();
    dom.clockDate.textContent = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} · ${WEEKDAYS[d.getDay()]}`;
    dom.clockTime.textContent = clockTime(d);
  }

  // ── Drawers / parameter panel / export ─────────────────
  function closeDrawers() {
    dom.drawer.classList.remove('open');
    dom.paramDrawer.classList.remove('open');
    dom.drawerBackdrop.classList.remove('open');
    dom.drawer.setAttribute('aria-hidden', 'true');
    dom.paramDrawer.setAttribute('aria-hidden', 'true');
  }

  function openDrawer() {
    closePhotoViewer();
    dom.paramDrawer.classList.remove('open');
    dom.paramDrawer.setAttribute('aria-hidden', 'true');
    dom.drawer.classList.add('open');
    dom.drawerBackdrop.classList.add('open');
    dom.drawer.setAttribute('aria-hidden', 'false');
  }

  function openParamDrawer() {
    closePhotoViewer();
    updateParamUI();
    dom.drawer.classList.remove('open');
    dom.drawer.setAttribute('aria-hidden', 'true');
    dom.paramDrawer.classList.add('open');
    dom.drawerBackdrop.classList.add('open');
    dom.paramDrawer.setAttribute('aria-hidden', 'false');
  }

  function syncParamOutputs() {
    if (!dom.paramSpeed) return;
    dom.paramSpeedOut.textContent = `${Number(dom.paramSpeed.value).toFixed(1)} m/s`;
    dom.paramAltitudeOut.textContent = `${Number(dom.paramAltitude.value)} m`;
    dom.paramGimbalOut.textContent = `${Number(dom.paramGimbal.value)}°`;
    dom.paramReturnBatteryOut.textContent = `${Number(dom.paramReturnBattery.value)}%`;
    dom.paramDetectRadiusOut.textContent = `${Number(dom.paramDetectRadius.value)} m`;
    dom.paramSimSpeedOut.textContent = `${Number(dom.paramSimSpeed.value)}×`;
  }

  function updateParamUI() {
    if (!dom.paramSpeed) return;
    const rt = state.drones.get(state.selectedDroneId);
    if (!rt) return;
    dom.paramTargetName.textContent = `${rt.callsign} · ${rt.id} · ${rt.route.name}`;
    dom.paramSpeed.value = String(rt.speed);
    dom.paramAltitude.value = String(rt.altitude);
    dom.paramGimbal.value = String(rt.gimbal);
    dom.paramReturnBattery.value = String(state.settings.batteryReturn);
    dom.paramDetectRadius.value = String(state.settings.detectRadius);
    dom.paramSimSpeed.value = String(state.settings.simSpeed);
    syncParamOutputs();
  }

  function resetParams() {
    for (const rt of state.drones.values()) {
      rt.speed = rt.defaultSpeed;
      rt.altitude = rt.defaultAltitude;
      rt.gimbal = rt.defaultGimbal;
    }
    state.settings = { ...DEFAULT_SETTINGS };
    updateParamUI();
    addLog('已恢复默认无人机参数');
    showToast('已恢复默认参数');
  }

  function bindParamControls() {
    if (!dom.paramSpeed) return;
    const currentDrone = () => state.drones.get(state.selectedDroneId);
    dom.paramSpeed.addEventListener('input', () => {
      const rt = currentDrone();
      if (rt) rt.speed = Number(dom.paramSpeed.value);
      syncParamOutputs();
    });
    dom.paramAltitude.addEventListener('input', () => {
      const rt = currentDrone();
      if (rt) rt.altitude = Number(dom.paramAltitude.value);
      syncParamOutputs();
    });
    dom.paramGimbal.addEventListener('input', () => {
      const rt = currentDrone();
      if (rt) rt.gimbal = Number(dom.paramGimbal.value);
      syncParamOutputs();
    });
    dom.paramReturnBattery.addEventListener('input', () => {
      state.settings.batteryReturn = Number(dom.paramReturnBattery.value);
      syncParamOutputs();
    });
    dom.paramDetectRadius.addEventListener('input', () => {
      state.settings.detectRadius = Number(dom.paramDetectRadius.value);
      syncParamOutputs();
    });
    dom.paramSimSpeed.addEventListener('input', () => {
      state.settings.simSpeed = Number(dom.paramSimSpeed.value);
      syncParamOutputs();
    });
    dom.paramReset.addEventListener('click', resetParams);
  }

  function fillSources() {
    dom.sourceList.innerHTML = DATA.meta.sources.map((s) => `<li>${esc(s)}</li>`).join('');
  }

  function exportReport() {
    const now = new Date();
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
    const events = [...state.events].sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const pending = events.filter((e) => e.status === 'pending').length;
    const assigned = events.filter((e) => e.status === 'assigned').length;
    const resolved = events.filter((e) => e.status === 'resolved').length;
    const eventRows = events.map((ev) => {
      const cat = CATEGORY[ev.category] || CATEGORY.bank;
      const route = state.routesById.get(ev.routeId);
      return `<tr><td>${esc(ev.id)}</td><td>${esc(cat.label)}</td><td>${esc(ev.title)}</td><td>${esc(route ? route.name : '')}</td><td>${ev.confidence}%</td><td>${shortTime(ev.ts || Date.now())}</td><td>${esc(ev.droneId || '--')}</td><td>${esc(STATUS_LABEL[ev.status] || '待核实')}</td></tr>`;
    }).join('');
    const routeRows = DATA.routes.map((r) => {
      const rt = Array.from(state.drones.values()).find((d) => d.routeId === r.id);
      return `<tr><td>${esc(r.name)}（${esc(r.subtitle)}）</td><td>${esc(r.district)}</td><td>${r.lengthKm.toFixed(1)} km</td><td>${r.waypoints}</td><td>${rt ? esc(rt.callsign) : '备选'}</td></tr>`;
    }).join('');
    const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>武威市无人机河道巡检简报</title>
<style>
  body{font-family:"Microsoft YaHei",sans-serif;color:#17252b;margin:36px;line-height:1.7;background:#fff}
  h1{font-size:22px;margin:0 0 4px} .sub{color:#5a7078;font-size:12px;margin-bottom:18px}
  .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0 22px}
  .card{border:1px solid #dbe7ea;border-radius:10px;padding:10px 12px;background:#f6fbfc}
  .card span{font-size:11px;color:#637b83;display:block}.card b{font-size:22px;color:#0f5f68}
  h2{font-size:15px;margin:24px 0 8px;border-left:3px solid #16a7b5;padding-left:8px}
  table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px}
  th,td{border:1px solid #dce7ea;padding:6px 7px;text-align:left;vertical-align:top}
  th{background:#eff7f8;color:#31525b;font-weight:600}
  .note{font-size:10px;color:#6b8087;background:#f6fafb;border:1px solid #e1ecef;border-radius:8px;padding:10px 12px;margin-top:18px}
  ul{font-size:11px;color:#526a72;padding-left:18px}
  @media print{body{margin:18mm}.cards{break-inside:avoid}}
</style></head><body>
<h1>武威市无人机河道巡检简报</h1>
<div class="sub">生成时间：${now.toLocaleString('zh-CN', { hour12: false })} · 石羊河流域 · 武威市</div>
<div class="cards">
  <div class="card"><span>在线无人机</span><b>${state.drones.size} / 5</b></div>
  <div class="card"><span>巡航里程</span><b>${dom.statDistance.textContent} km</b></div>
  <div class="card"><span>识别事件</span><b>${events.length} 条</b></div>
  <div class="card"><span>待核实</span><b>${pending} 条</b></div>
</div>
<h2>事件清单</h2>
<table><thead><tr><th>编号</th><th>类型</th><th>事件</th><th>河段</th><th>置信度</th><th>时间</th><th>无人机</th><th>状态</th></tr></thead><tbody>${eventRows || '<tr><td colspan="8">暂无识别事件</td></tr>'}</tbody></table>
<div class="sub">事件状态统计：待核实 ${pending} 条 / 已派单 ${assigned} 条 / 已处置 ${resolved} 条</div>
<h2>巡检河段</h2>
<table><thead><tr><th>河段</th><th>区县</th><th>中心线长度</th><th>航点</th><th>执行无人机</th></tr></thead><tbody>${routeRows}</tbody></table>
<div class="note">本简报由“武威市无人机河道自动巡检系统”演示版生成。地图底图、河道中心线与天气为真实数据；无人机遥测、识别事件与置信度为浏览器内仿真数据，仅用于功能演示，不代表真实飞行或真实事件，不能作为执法依据。真实接入需飞控/机场、空域审批、图传、RTK 与 AI 模型及人工复核。</div>
<h2>数据来源</h2><ul>${DATA.meta.sources.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `武威市无人机河道巡检简报_${stamp}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    addLog('巡检简报已导出');
  }

  // ── Bindings & init ────────────────────────────────────
  function bindControls() {
    dom.btnInfo.addEventListener('click', openDrawer);
    dom.btnParams.addEventListener('click', () => {
      if (dom.paramDrawer.classList.contains('open')) closeDrawers();
      else openParamDrawer();
    });
    dom.btnCloseDrawer.addEventListener('click', closeDrawers);
    dom.paramClose.addEventListener('click', closeDrawers);
    dom.drawerBackdrop.addEventListener('click', closeDrawers);
    dom.btnExport.addEventListener('click', exportReport);
    dom.btnShuffleEvents.addEventListener('click', shuffleEvents);

    dom.layerToggle.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-layer]');
      if (!btn) return;
      setBaseLayer(btn.dataset.layer);
    });

    dom.btnStart.addEventListener('click', toggleInspection);
    dom.btnEStop.addEventListener('click', emergencyStop);
    dom.btnReturn.addEventListener('click', returnAll);
    dom.btnOverview.addEventListener('click', () => fitAll(true));
    dom.btnZoomIn.addEventListener('click', () => map.zoomIn());
    dom.btnZoomOut.addEventListener('click', () => map.zoomOut());

    dom.eventFeed.addEventListener('click', (event) => {
      if (event.target.closest('[data-open-photo]')) return;
      const card = event.target.closest('.event-card');
      if (!card) return;
      focusEvent(card.dataset.eventId);
    });
    dom.eventFeed.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.target.closest('[data-open-photo]')) return;
      if (event.target.classList.contains('event-card')) {
        event.preventDefault();
        focusEvent(event.target.dataset.eventId);
      }
    });

    // 事件卡、地图弹窗中的照片入口（事件委托）
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-open-photo]');
      if (!trigger) return;
      event.preventDefault();
      event.stopPropagation();
      openPhotoViewer(trigger.dataset.openPhoto, Number(trigger.dataset.photoIndex || 0));
    });

    dom.photoClose.addEventListener('click', closePhotoViewer);
    dom.photoBackdrop.addEventListener('click', closePhotoViewer);
    dom.photoPrev.addEventListener('click', () => stepPhoto(-1));
    dom.photoNext.addEventListener('click', () => stepPhoto(1));
    dom.photoThumbs.addEventListener('click', (event) => {
      const thumb = event.target.closest('[data-photo-thumb]');
      if (!thumb) return;
      state.photoIndex = Number(thumb.dataset.photoThumb) || 0;
      renderPhotoViewer();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (dom.photoViewer.classList.contains('open')) closePhotoViewer();
        else closeDrawers();
        return;
      }
      if (dom.photoViewer.classList.contains('open')) {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepPhoto(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepPhoto(1);
        }
      }
    });

    bindParamControls();

    window.addEventListener('resize', () => {
      setTimeout(() => map?.invalidateSize(), 200);
    });
  }

  function init() {
    prepareData();
    fillSources();
    initMap();
    initRoutes();
    buildRouteList();
    initDrones();
    buildDroneTabs();
    initTelemetry();
    bindControls();
    initEvents();
    fitAll(false);
    updateRouteSelection();
    updateRunUI();
    updateTelemetry();
    updateParamUI();
    updateStats();
    updateClock();
    setInterval(updateClock, 1000);
    loadWeather();
    addLog('自动巡检编队已起飞，5 条航线执行中');
    state.lastFrame = performance.now();
    state.lastUi = 0;
    requestAnimationFrame(tick);
  }

  init();
})();
