import React from 'react';

export function ContactUs() {
  const contacts = [
    {
      label: '07035316710',
      phone: '+2347035316710',
      whatsapp: '2347035316710'
    },
    
  ];

  const whatsappMessage = encodeURIComponent(
    'Hello ASARTUN DATA LINK, I need assistance.'
  );

  const linkStyle = {
    display: 'block',
    padding: '13px 16px',
    borderRadius: '10px',
    textAlign: 'center',
    textDecoration: 'none',
    fontWeight: 600,
    background: '#f3f4f6',
    color: '#111827'
  };

  return (
    <div className="form-card">
      <h3>Contact Us</h3>

      <p className="muted">
        Need assistance? Contact ASARTUN DATA LINK
        through any of the channels below.
      </p>

      <div style={{ marginTop: '20px' }}>
        <h4>Call Us</h4>

        <div
          style={{
            display: 'grid',
            gap: '10px',
            marginTop: '10px'
          }}
        >
          {contacts.map(contact => (
            <a
              key={contact.phone}
              href={`tel:${contact.phone}`}
              style={linkStyle}
            >
              📞 {contact.label}
            </a>
          ))}
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <h4>WhatsApp Support</h4>

        <div
          style={{
            display: 'grid',
            gap: '10px',
            marginTop: '10px'
          }}
        >
          {contacts.map(contact => (
            <a
              key={contact.whatsapp}
              href={
                `https://wa.me/${contact.whatsapp}` +
                `?text=${whatsappMessage}`
              }
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...linkStyle,
                background: '#dcfce7',
                color: '#166534'
              }}
            >
              WhatsApp: {contact.label}
            </a>
          ))}
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <h4>Email Support</h4>

        <a
          href="mailto:support@asartun.com.ng"
          style={linkStyle}
        >
          ✉️ support@asartun.com.ng
        </a>
      </div>

      <div style={{ marginTop: '24px' }}>
        <h4>Our Office</h4>

        <p className="muted">
          ASARTUN STORE LIMITED
          <br />
          Gwazange, Argungu,
          <br />
          Kebbi State, Nigeria.
        </p>
      </div>
    </div>
  );
}
