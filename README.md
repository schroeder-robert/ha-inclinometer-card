# Inclinometer Card

A Home Assistant dashboard card that shows the tilt of a vehicle from the
front, the rear and the side. The angle is coloured by thresholds and, with
track width and wheelbase configured, the card tells you which side to raise
and by how much to get level.

Works with any tilt sensors, e.g. the [MPU-6050 integration](https://github.com/schroeder-robert/ha-mpu6050).

## Installation

### HACS

### Marketplace

1. Settings → Marketplace → Add from link → `https://github.com/schroeder-robert/ha-inclinometer-card` → Add.
2. Install **Inclinometer Card**.

### Manual

Copy `inclinometer-card.js` to `config/www/` and add it as a dashboard
resource: *Settings → Dashboards → ⋮ → Resources →* `/local/inclinometer-card.js`
(JavaScript module).

## Configuration

The card has a visual editor. In YAML:

```yaml
type: custom:inclinometer-card
entity_x: sensor.mpu_6050_tilt_x   # roll, left/right
entity_y: sensor.mpu_6050_tilt_y   # pitch, front/rear
title: Henry
track_width: 175                   # cm, enables the "raise left/right" hint
wheelbase: 375                     # cm, enables the "raise front/rear" hint
warning: 2                         # degrees, orange from here
critical: 5                        # degrees, red from here
```

| Option | Default | Description |
|---|---|---|
| `entity_x` | required | Tilt left/right in degrees |
| `entity_y` | required | Tilt front/rear in degrees |
| `title` | | Card title |
| `views` | `[front, rear, side]` | Which views to show and in which order |
| `invert_x`, `invert_y` | `false` | Flip the direction of an axis |
| `side_facing` | `left` | Direction the vehicle faces in the side view |
| `track_width`, `wheelbase` | | In cm, for the raise hints |
| `warning`, `critical` | `2`, `5` | Thresholds in degrees |
| `image_front`, `image_rear`, `image_side` | generic van | URLs of own images, e.g. `/local/van/side.png` |
| `transition` | `1000` | Animation time in ms |

### Checking the directions

Put a block under one wheel and check that the picture tilts the same way
and that the hint names the other side. If not, use `invert_x` / `invert_y`.

### Own images

Place transparent PNG or SVG images in `config/www/` (served as `/local/`).
The vehicle should stand on the bottom edge of the image; side views should
face in the direction set with `side_facing`.
