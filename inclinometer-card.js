/**
 * Inclinometer card for Home Assistant.
 *
 * Shows the tilt of a vehicle from the front, the rear and the side, colours
 * the angle by thresholds and tells how much to raise which side to get level.
 *
 * type: custom:inclinometer-card
 * entity_x: sensor.mpu_6050_tilt_x   # roll  (left/right)
 * entity_y: sensor.mpu_6050_tilt_y   # pitch (front/rear)
 */

const VERSION = '1.0.0'

const DEFAULTS = {
  views: ['front', 'rear', 'side'],
  invert_x: false,
  invert_y: false,
  side_facing: 'left',
  warning: 2,
  critical: 5,
  transition: 1000
}

const TEXT = {
  en: {
    front: 'Front', rear: 'Rear', side: 'Side', level: 'Level',
    raise: 'Raise {side} by {cm} cm',
    left: 'left', right: 'right', front_side: 'front', rear_side: 'rear',
    unavailable: 'unavailable',
    // editor
    entity_x: 'Tilt X (left/right)', entity_y: 'Tilt Y (front/rear)', title: 'Title',
    invert_x: 'Invert X', invert_y: 'Invert Y', side_facing: 'Vehicle faces in side view',
    facing_left: 'Left', facing_right: 'Right',
    track_width: 'Track width (for raise hint)', wheelbase: 'Wheelbase (for raise hint)',
    warning: 'Warning from', critical: 'Critical from',
    image_front: 'Image front (URL)', image_rear: 'Image rear (URL)', image_side: 'Image side (URL)'
  },
  de: {
    front: 'Front', rear: 'Heck', side: 'Seite', level: 'Waagerecht',
    raise: '{side} {cm} cm anheben',
    left: 'Links', right: 'Rechts', front_side: 'Vorne', rear_side: 'Hinten',
    unavailable: 'nicht verfügbar',
    entity_x: 'Neigung X (links/rechts)', entity_y: 'Neigung Y (vorne/hinten)', title: 'Titel',
    invert_x: 'X invertieren', invert_y: 'Y invertieren', side_facing: 'Fahrzeug zeigt in der Seitenansicht nach',
    facing_left: 'Links', facing_right: 'Rechts',
    track_width: 'Spurweite (für Anhebe-Hinweis)', wheelbase: 'Radstand (für Anhebe-Hinweis)',
    warning: 'Warnung ab', critical: 'Kritisch ab',
    image_front: 'Bild Front (URL)', image_rear: 'Bild Heck (URL)', image_side: 'Bild Seite (URL)'
  }
}

// Generic van drawings, used when no own images are configured.
const WHEEL = (cx, cy, r) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2b2b2b"/><circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#9a9a9a"/>`

const SVG = {
  side: `<svg viewBox="0 0 220 100" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 78 V40 Q12 30 20 26 L48 10 Q52 8 58 8 H206 Q212 8 212 14 V78 Z" fill="#f4f4f4" stroke="#555" stroke-width="2"/>
    <path d="M22 38 L50 18 H64 V38 Z" fill="#5b6b7a"/>
    <rect x="72" y="18" width="40" height="20" rx="2" fill="#5b6b7a"/>
    <rect x="150" y="18" width="44" height="20" rx="2" fill="#5b6b7a"/>
    <line x1="68" y1="12" x2="68" y2="76" stroke="#bbb" stroke-width="1.5"/>
    <line x1="120" y1="12" x2="120" y2="76" stroke="#bbb" stroke-width="1.5"/>
    <rect x="8" y="64" width="10" height="10" rx="2" fill="#777"/>
    ${WHEEL(44, 80, 14)}${WHEEL(178, 80, 14)}
  </svg>`,
  front: `<svg viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="34" width="8" height="12" rx="2" fill="#555"/><rect x="106" y="34" width="8" height="12" rx="2" fill="#555"/>
    ${WHEEL(28, 96, 11)}${WHEEL(92, 96, 11)}
    <path d="M16 92 V30 Q16 6 40 6 H80 Q104 6 104 30 V92 Z" fill="#f4f4f4" stroke="#555" stroke-width="2"/>
    <path d="M24 46 L30 20 Q32 16 38 16 H82 Q88 16 90 20 L96 46 Z" fill="#5b6b7a"/>
    <rect x="22" y="58" width="16" height="8" rx="2" fill="#ffe9a8"/><rect x="82" y="58" width="16" height="8" rx="2" fill="#ffe9a8"/>
    <rect x="44" y="58" width="32" height="12" rx="2" fill="#777"/>
    <rect x="18" y="78" width="84" height="8" rx="3" fill="#888"/>
  </svg>`,
  rear: `<svg viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg">
    ${WHEEL(28, 96, 11)}${WHEEL(92, 96, 11)}
    <path d="M16 92 V18 Q16 6 28 6 H92 Q104 6 104 18 V92 Z" fill="#f4f4f4" stroke="#555" stroke-width="2"/>
    <rect x="24" y="16" width="32" height="24" rx="2" fill="#5b6b7a"/><rect x="64" y="16" width="32" height="24" rx="2" fill="#5b6b7a"/>
    <line x1="60" y1="8" x2="60" y2="82" stroke="#bbb" stroke-width="1.5"/>
    <rect x="18" y="56" width="8" height="14" rx="2" fill="#d9534f"/><rect x="94" y="56" width="8" height="14" rx="2" fill="#d9534f"/>
    <rect x="18" y="80" width="84" height="8" rx="3" fill="#888"/>
  </svg>`
}

const svgUrl = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`

class InclinometerCard extends HTMLElement {
  static getStubConfig (hass) {
    const sensors = Object.keys(hass?.states || {}).filter((id) => id.startsWith('sensor.'))
    const find = (axis) =>
      sensors.find((id) => new RegExp(`_(tilt|neigung)_${axis}$`).test(id)) || ''
    return { entity_x: find('x'), entity_y: find('y') }
  }

  static getConfigForm () {
    const t = (key) => (TEXT[document.documentElement.lang?.slice(0, 2)] || TEXT.en)[key] || key
    const number = (unit, max) => ({ number: { min: 0, max, step: unit === '°' ? 0.5 : 1, mode: 'box', unit_of_measurement: unit } })
    return {
      schema: [
        { name: 'entity_x', required: true, selector: { entity: { domain: 'sensor' } } },
        { name: 'entity_y', required: true, selector: { entity: { domain: 'sensor' } } },
        { name: 'title', selector: { text: {} } },
        {
          type: 'grid',
          name: '',
          schema: [
            { name: 'invert_x', selector: { boolean: {} } },
            { name: 'invert_y', selector: { boolean: {} } }
          ]
        },
        {
          name: 'side_facing',
          selector: {
            select: {
              mode: 'dropdown',
              options: [
                { value: 'left', label: t('facing_left') },
                { value: 'right', label: t('facing_right') }
              ]
            }
          }
        },
        {
          type: 'grid',
          name: '',
          schema: [
            { name: 'track_width', selector: number('cm', 400) },
            { name: 'wheelbase', selector: number('cm', 800) },
            { name: 'warning', selector: number('°', 45) },
            { name: 'critical', selector: number('°', 45) }
          ]
        },
        { name: 'image_front', selector: { text: {} } },
        { name: 'image_rear', selector: { text: {} } },
        { name: 'image_side', selector: { text: {} } }
      ],
      computeLabel: (schema) => t(schema.name)
    }
  }

  setConfig (config) {
    if (!config.entity_x || !config.entity_y) {
      throw new Error('entity_x and entity_y are required')
    }
    const views = config.views || DEFAULTS.views
    if (!Array.isArray(views) || views.some((v) => !['front', 'rear', 'side'].includes(v))) {
      throw new Error('views must be a list of front, rear and side')
    }
    this._config = { ...DEFAULTS, ...config, views }
    this._last = null
    this._render()
    if (this._hass) this._update()
  }

  set hass (hass) {
    this._hass = hass
    if (this._config) this._update()
  }

  getCardSize () {
    return 4
  }

  getGridOptions () {
    return { columns: 12, min_columns: 6, rows: 4, min_rows: 3 }
  }

  _t (key) {
    const lang = (this._hass?.locale?.language || this._hass?.language || 'en').slice(0, 2)
    return (TEXT[lang] || TEXT.en)[key] || TEXT.en[key] || key
  }

  _render () {
    const c = this._config
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' })
    const image = (view) => c[`image_${view}`] || svgUrl(SVG[view])
    this.shadowRoot.innerHTML = `
      <style>
        ha-card { display: block; padding: 16px; }
        .title { font-size: 1.2em; margin: 0 0 12px; }
        .views { display: grid; grid-template-columns: repeat(${c.views.length}, 1fr); gap: 16px; }
        .view { display: flex; flex-direction: column; align-items: center; min-width: 0; }
        .dial { position: relative; width: 100%; max-width: 220px; aspect-ratio: 1; }
        .disc {
          position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
          border: 3px solid var(--divider-color, #999); box-sizing: border-box;
          background: linear-gradient(0deg, #65afd1 50%, #3588eb 100%);
          transition: transform ${Number(c.transition)}ms ease-out;
        }
        .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 23%;
          background: #746853; border-top: 1px solid #5e5545; }
        .vehicle { position: absolute; left: 50%; bottom: 23%; width: 52%;
          transform: translateX(-50%); display: block; }
        .side .ground { height: 33%; }
        .side .vehicle { bottom: 33%; width: 76%; }
        .tick { position: absolute; top: 50%; width: 9%; height: 2px; margin-top: -1px;
          background: #fff; opacity: .85; z-index: 1; box-shadow: 0 0 2px rgba(0,0,0,.6); }
        .tick.l { left: 3px; } .tick.r { right: 3px; }
        .badge {
          position: absolute; left: 50%; bottom: 0; transform: translate(-50%, 35%);
          min-width: 3.4em; padding: .25em .6em; border-radius: 1em; box-sizing: border-box;
          text-align: center; font-weight: 600; color: #fff; white-space: nowrap;
          background: var(--state-icon-color, #444); transition: background-color .3s;
        }
        .badge.ok { background: var(--success-color, #43a047); }
        .badge.warning { background: var(--warning-color, #ffa600); }
        .badge.critical { background: var(--error-color, #db4437); }
        .label { margin-top: 1.1em; color: var(--secondary-text-color); }
        .hints { margin-top: 14px; text-align: center; min-height: 1.4em; }
        .hints span + span::before { content: ' · '; }
        .unavailable .disc { filter: grayscale(1); opacity: .5; }
      </style>
      <ha-card>
        ${c.title ? `<div class="title">${escapeHtml(c.title)}</div>` : ''}
        <div class="views">
          ${c.views.map((view) => `
            <div class="view ${view}" data-view="${view}">
              <div class="dial">
                <div class="tick l"></div><div class="tick r"></div>
                <div class="disc">
                  <div class="ground"></div>
                  <img class="vehicle" alt="" src="${escapeHtml(image(view))}">
                </div>
                <div class="badge">–</div>
              </div>
              <div class="label"></div>
            </div>`).join('')}
        </div>
        <div class="hints"></div>
      </ha-card>`
  }

  _angle (entityId, invert) {
    const state = this._hass.states[entityId]
    const value = parseFloat(state?.state)
    if (!Number.isFinite(value)) return null
    return invert ? -value : value
  }

  _update () {
    const c = this._config
    const x = this._angle(c.entity_x, c.invert_x)
    const y = this._angle(c.entity_y, c.invert_y)
    const lang = this._hass.locale?.language || this._hass.language
    const key = `${x}|${y}|${lang}`
    if (key === this._last) return
    this._last = key

    // Rotation of each view (CSS: positive = clockwise). Seen from the rear a
    // positive X lowers the right side; the front view is mirrored.
    const angles = { front: x === null ? null : -x, rear: x, side: y }
    const values = { front: x, rear: x, side: y }
    const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 })

    for (const view of c.views) {
      const el = this.shadowRoot.querySelector(`[data-view="${view}"]`)
      const value = values[view]
      el.classList.toggle('unavailable', value === null)
      el.querySelector('.disc').style.transform = `rotate(${angles[view] ?? 0}deg)`
      const badge = el.querySelector('.badge')
      badge.textContent = value === null ? '–' : `${format.format(Math.abs(value))}°`
      badge.className = `badge ${value === null ? '' : this._level(value)}`
      el.querySelector('.label').textContent = this._t(view)
    }
    this._renderHints(x, y, lang)
  }

  _level (value) {
    const abs = Math.abs(value)
    if (abs >= Number(this._config.critical)) return 'critical'
    if (abs >= Number(this._config.warning)) return 'warning'
    return 'ok'
  }

  _renderHints (x, y, lang) {
    const c = this._config
    const hints = []
    const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 })
    const raise = (length, angle, positiveSide, negativeSide) => {
      if (!length || angle === null) return
      const cm = Math.abs(length * Math.tan((angle * Math.PI) / 180))
      if (cm < 0.5) return
      hints.push(this._t('raise')
        .replace('{side}', this._t(angle > 0 ? positiveSide : negativeSide))
        .replace('{cm}', format.format(cm)))
    }
    // Positive X: right side low. Positive Y: right side of the side view low.
    raise(Number(c.track_width), x, 'right', 'left')
    const [imageRight, imageLeft] = c.side_facing === 'right'
      ? ['front_side', 'rear_side']
      : ['rear_side', 'front_side']
    raise(Number(c.wheelbase), y, imageRight, imageLeft)

    const el = this.shadowRoot.querySelector('.hints')
    const configured = Number(c.track_width) || Number(c.wheelbase)
    if (!configured || x === null || y === null) {
      el.innerHTML = ''
    } else if (!hints.length) {
      el.innerHTML = `<span>${escapeHtml(this._t('level'))} ✓</span>`
    } else {
      el.innerHTML = hints.map((h) => `<span>↥ ${escapeHtml(h)}</span>`).join('')
    }
  }
}

function escapeHtml (value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch])
}

customElements.define('inclinometer-card', InclinometerCard)

window.customCards = window.customCards || []
window.customCards.push({
  type: 'inclinometer-card',
  name: 'Inclinometer Card',
  description: 'Vehicle tilt from front, rear and side with leveling hints.',
  preview: true,
  documentationURL: 'https://github.com/schroeder-robert/ha-inclinometer-card'
})

console.info(`%c INCLINOMETER-CARD %c ${VERSION} `, 'background:#3588eb;color:#fff', '')
