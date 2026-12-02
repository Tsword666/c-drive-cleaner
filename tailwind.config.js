/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        hud: {
          bg: '#05070d',
          panel: '#0a0f1e',
          cyan: '#00f0ff',
          purple: '#a855f7',
          orange: '#ff6b00',
          red: '#ff2d55',
          green: '#22ff88',
          dim: '#8b9bb4'
        }
      },
      fontFamily: {
        orbitron: ['Orbitron', 'Microsoft YaHei', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        yahei: ['"Microsoft YaHei"', 'sans-serif']
      },
      animation: {
        'scan-band': 'scanBand 7s linear infinite',
        'radar-spin': 'radarSpin 2.2s linear infinite',
        'pulse-ring': 'pulseRing 2s ease-out infinite',
        'flicker': 'flicker 0.12s steps(2) 3'
      },
      keyframes: {
        scanBand: {
          '0%': { transform: 'translateY(-30vh)' },
          '100%': { transform: 'translateY(130vh)' }
        },
        radarSpin: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' }
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.9' },
          '100%': { transform: 'scale(1.6)', opacity: '0' }
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.2' }
        }
      }
    }
  },
  plugins: []
}
