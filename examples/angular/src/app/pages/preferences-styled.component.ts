import { Component } from '@angular/core';
import { CourierPreferencesComponent, type CourierPreferencesTheme } from '@trycourier/courier-angular';

const FONT = 'Poppins';
const ACCENT = '#8B5CF6';

const lightTheme: CourierPreferencesTheme = {
  primaryColor: ACCENT,
  container: { font: { family: FONT, color: '#1E1B2E' } },
  loading: { font: { family: FONT, size: '14px', weight: '400', color: '#6B6580' } },
  error: { title: { font: { family: FONT, size: '14px', weight: '400', color: '#DC2626' } } },
  section: { title: { family: FONT, size: '18px', weight: '600', color: '#1E1B2E' } },
  topic: {
    title: { family: FONT, size: '16px', weight: '500', color: '#1E1B2E' },
    statusLabel: { family: FONT, size: '13px', weight: '400', color: '#8A82A3' },
    toggle: { trackColor: '#D9D3EC', trackActiveColor: ACCENT, thumbColor: '#FFFFFF', borderRadius: '12px' },
  },
  digest: {
    font: { family: FONT, size: '14px', weight: '400', color: '#6B6580' },
    selectedFont: { family: FONT, size: '14px', weight: '600', color: '#1E1B2E' },
    iconColor: ACCENT,
    radio: { ringColor: '#D9D3EC', checkedColor: ACCENT },
  },
  channelChip: {
    font: { family: FONT, size: '14px', weight: '400', color: '#6B6580' },
    selectedFont: { family: FONT, size: '14px', weight: '600', color: '#1E1B2E' },
    divider: '1px solid #ECE8F7',
    checkbox: { checkedColor: ACCENT },
  },
};

const darkTheme: CourierPreferencesTheme = {
  primaryColor: ACCENT,
  container: { font: { family: FONT, color: '#F5F3FB' } },
  loading: { font: { family: FONT, size: '14px', weight: '400', color: '#A39FB8' } },
  error: { title: { font: { family: FONT, size: '14px', weight: '400', color: '#F87171' } } },
  section: { title: { family: FONT, size: '18px', weight: '600', color: '#F5F3FB' } },
  topic: {
    title: { family: FONT, size: '16px', weight: '500', color: '#F5F3FB' },
    statusLabel: { family: FONT, size: '13px', weight: '400', color: '#A39FB8' },
    toggle: { trackColor: '#3A3552', trackActiveColor: ACCENT, thumbColor: '#FFFFFF', borderRadius: '12px' },
  },
  digest: {
    font: { family: FONT, size: '14px', weight: '400', color: '#A39FB8' },
    selectedFont: { family: FONT, size: '14px', weight: '600', color: '#F5F3FB' },
    iconColor: '#B79CFF',
    radio: { ringColor: '#3A3552', checkedColor: '#B79CFF' },
  },
  channelChip: {
    font: { family: FONT, size: '14px', weight: '400', color: '#A39FB8' },
    selectedFont: { family: FONT, size: '14px', weight: '600', color: '#F5F3FB' },
    divider: '1px solid #2E2A40',
    checkbox: { checkedColor: '#B79CFF' },
  },
};

// With no mode set, the component follows the system theme, so it picks
// lightTheme or darkTheme to match.

@Component({
  selector: 'app-preferences-styled',
  standalone: true,
  imports: [CourierPreferencesComponent],
  template: `
    <!-- With no mode set, the component follows the system theme, so it picks
         lightTheme or darkTheme to match. -->
    <courier-preferences [lightTheme]="lightTheme" [darkTheme]="darkTheme" />
  `,
})
export class PreferencesStyledComponent {
  readonly lightTheme = lightTheme;
  readonly darkTheme = darkTheme;
}
