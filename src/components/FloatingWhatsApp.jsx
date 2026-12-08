import React, { useState } from 'react';

export function FloatingWhatsApp() {
  const [isOpen, setIsOpen] = useState(false);

  const message = encodeURIComponent(
    'Hello ASARTUN DATA LINK, I need assistance.'
  );

  const contacts = [
    {
      label: 'WhatsApp Support 1',
      number: '2347035316710'
    },
    
  ];

  return (
    <>
      <style>
        {`
          @keyframes asartunWhatsAppPulse {
            0% {
              box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.5);
            }
            70% {
              box-shadow: 0 0 0 14px rgba(37, 211, 102, 0);
            }
            100% {
              box-shadow: 0 0 0 0 rgba(37, 211, 102, 0);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .asartun-whatsapp-button {
              animation: none !important;
            }
          }
        `}
      </style>

      <div
        style={{
          position: 'fixed',
          right: '16px',
          bottom: '90px',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '12px'
        }}
      >
        {isOpen && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '14px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
              width: '220px',
              maxWidth: 'calc(100vw - 32px)'
            }}
          >
            <p
              style={{
                color: '#111827',
                fontWeight: 700,
                margin: '0 0 12px',
                textAlign: 'center'
              }}
            >
              Chat with ASARTUN
            </p>

            {contacts.map(contact => (
              <a
                key={contact.number}
                href={
                  `https://wa.me/${contact.number}` +
                  `?text=${message}`
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                style={{
                  display: 'block',
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '12px',
                  borderRadius: '9px',
                  textDecoration: 'none',
                  textAlign: 'center',
                  fontWeight: 600,
                  marginTop: '8px'
                }}
              >
                {contact.label}
              </a>
            ))}
          </div>
        )}

        <button
          type="button"
          className="asartun-whatsapp-button"
          aria-label={
            isOpen
              ? 'Close WhatsApp support'
              : 'Open WhatsApp support'
          }
          aria-expanded={isOpen}
          onClick={() => setIsOpen(open => !open)}
          style={{
            width: '58px',
            height: '58px',
            borderRadius: '50%',
            border: 'none',
            background: '#25D366',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
            animation: 'asartunWhatsAppPulse 2s infinite'
          }}
        >
          {isOpen ? (
            <span style={{ fontSize: '28px' }}>
              ×
            </span>
          ) : (
            <svg
              width="31"
              height="31"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M20.52 3.48A11.87 11.87 0 0 0 12.05 0C5.49 0 .15 5.34.14 11.9a11.8 11.8 0 0 0 1.59 5.93L0 24l6.33-1.66a11.9 11.9 0 0 0 5.72 1.46h.01c6.56 0 11.9-5.34 11.91-11.9a11.82 11.82 0 0 0-3.45-8.42ZM12.06 21.8a9.88 9.88 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.67-.24-.38a9.85 9.85 0 0 1-1.52-5.25c0-5.46 4.45-9.9 9.92-9.9a9.84 9.84 0 0 1 7 2.9 9.84 9.84 0 0 1 2.89 7.01c0 5.46-4.45 9.9-9.89 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/>
            </svg>
          )}
        </button>
      </div>
    </>
  );
}
