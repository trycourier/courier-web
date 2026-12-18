import { useNavigate } from 'react-router-dom';
import { CourierToast, useCourier, type CourierToastTheme } from '@trycourier/courier-react-17';
import ToastIcon from './toast-icon.svg?raw';

const themedToast: CourierToastTheme = {
  item: {
    title: {
      color: '#6366f1',
      weight: '600',
      family: 'Poppins',
      size: '15px',
    },
    body: {
      family: 'Poppins',
      size: '14px',
    },
    actions: {
      font: {
        family: 'Poppins',
        size: '13px',
        weight: '500',
      },
    },
    backgroundColor: '#edeefc',
    border: '1px solid #cdd1ff',
    borderRadius: '15px',
    icon: {
      svg: ToastIcon,
    },
  },
};

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

export default function ToastThemed() {
  const courier = useCourier();
  const navigate = useNavigate();

  const showToast = () => {
    courier.toast.addMessage({
      messageId: `themed-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
      actions: [
        { content: 'View inbox', href: '/examples/inbox' },
        { content: 'Dismiss' },
      ],
    });
  };

  return (
    <>
      <button type="button" onClick={showToast}>Show a themed toast</button>
      <CourierToast
        lightTheme={themedToast}
        mode="light"
        onToastItemActionClick={({ message, action }) => {
          if (action.href) navigate(action.href);
          else courier.toast.removeMessage(message);
        }}
      />
    </>
  );
}
