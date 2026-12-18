'use client';

import { CourierInbox, type CourierInboxTheme } from '@trycourier/courier-react';

// One inbox, three themes. A value set on the theme beats the one the message's action
// carries. This theme sets shape and type but no colors, so actions keep the colors
// their template gave them.
const themed: CourierInboxTheme = {
  inbox: {
    list: {
      item: {
        actions: {
          borderRadius: '2px',
          font: { family: 'Poppins', weight: '600' },
          secondary: {
            borderRadius: '999px',
            hoverBackgroundColor: '#F3E8FF',
            activeBackgroundColor: '#E9D5FF',
          },
          tertiary: {
            borderRadius: '999px',
            hoverBackgroundColor: '#F3E8FF',
            activeBackgroundColor: '#E9D5FF',
          },
          link: {
            textDecoration: 'underline dotted',
            font: { family: 'Poppins', color: '#7C3AED', weight: '600' },
          },
        },
      },
    },
  },
};

// This theme sets colors too, so every action uses them, whatever the template said.
// The action's style (primary, secondary, tertiary, or link) still picks which block applies.
const overriding: CourierInboxTheme = {
  inbox: {
    list: {
      item: {
        actions: {
          backgroundColor: '#0F766E',
          hoverBackgroundColor: '#115E59',
          borderRadius: '6px',
          font: { family: 'Poppins', weight: '600', color: '#FFFFFF' },
          secondary: {
            backgroundColor: 'transparent',
            border: '1px solid #0F766E',
            font: { color: '#0F766E' },
          },
          tertiary: {
            backgroundColor: 'transparent',
            font: { color: '#0F766E' },
          },
          link: {
            textDecoration: 'underline',
            font: { color: '#0F766E', weight: '600' },
          },
        },
      },
    },
  },
};

function Pane({ title, theme }: { title: string; theme?: CourierInboxTheme }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <h2 style={{ margin: '0 0 8px', opacity: 0.7, fontSize: 13, fontWeight: 600 }}>{title}</h2>
      <div style={{ border: '1px solid rgb(127 127 127 / 0.25)', borderRadius: 8, overflow: 'hidden' }}>
        <CourierInbox lightTheme={theme} mode="light" height="560px" />
      </div>
    </section>
  );
}

export default function InboxStyles() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
      <Pane title="Default" />
      <Pane title="Shape and type only" theme={themed} />
      <Pane title="Colors too" theme={overriding} />
    </div>
  );
}
