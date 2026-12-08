import React from 'react';

export function WelcomePage({ onLogin, onRegister }) {
 const services = [
  {
    icon: "📶",
    title: "Data Bundles",
    description:
      "Affordable data bundles for MTN, Airtel, Glo and 9mobile.",
  },
  {
    icon: "📱",
    title: "Airtime Recharge",
    description:
      "Recharge your mobile line quickly and conveniently.",
  },
  {
    icon: "⚡",
    title: "Instant Digital Services",
    description:
      "Enjoy a simple and convenient experience for your everyday mobile needs.",
  },
];

 const colors = {
  background: "#0D2B20",
  header: "#12382B",
  cream: "#FFFFFF",
  white: "#FFFFFF",
  lightText: "#FFFFFF",
  mutedText: "#59675E",
  darkText: "#17352B",
  accent: "#FFFFFF",
};

  return (
    <div
      style={{
        minHeight: "100vh",
        background: colors.background,
        color: colors.white,
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* HEADER */}
      <header
        style={{
          padding: "20px 6%",
          background: colors.header,
          color: colors.white,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            ASARTUN
          </div>

          <div
            style={{
              fontSize: 11,
              letterSpacing: 2,
            }}
          >
            DATA LINK
          </div>
        </div>

        <button
          type="button"
          onClick={onLogin}
          style={{
            background: "transparent",
            color: colors.white,
            border: "1px solid #ffffff80",
            borderRadius: 10,
            padding: "10px 18px",
            cursor: "pointer",
          }}
        >
          Login
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main
        style={{
          maxWidth: 1000,
          margin: "auto",
          padding: "55px 6%",
        }}
      >
        {/* WELCOME SECTION */}
        <section
          style={{
            textAlign: "center",
            marginBottom: 50,
          }}
        >
          <p
            style={{
              color: colors.accent,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            WELCOME TO ASARTUN
          </p>

          <h1
            style={{
              fontSize: "clamp(30px, 6vw, 52px)",
              lineHeight: 1.15,
              margin: "15px 0",
              color: colors.white,
            }}
          >
          Stay Connected,
<br />
Anytime, Anywhere.
          </h1>

          <p
            style={{
              maxWidth: 570,
              margin: "0 auto 28px",
              color: colors.lightText,
              lineHeight: 1.7,
            }}
          >
           Buy affordable data bundles, recharge airtime,
and enjoy fast, convenient mobile services
with ASARTUN DATA LINK.
          </p>

          {/* GET STARTED */}
          <button
            type="button"
            onClick={onRegister}
            style={{
              background: colors.cream,
              color: colors.darkText,
              border: 0,
              borderRadius: 12,
              padding: "15px 35px",
              fontWeight: 700,
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            Get Started
          </button>

          <p
            style={{
              marginTop: 18,
              fontSize: 14,
              color: colors.lightText,
            }}
          >
            Already have an account?{" "}
            <button
              type="button"
              onClick={onLogin}
              style={{
                background: "none",
                border: 0,
                color: colors.cream,
                fontWeight: 700,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Login
            </button>
          </p>
        </section>

        {/* SERVICES SECTION */}
        <h2
          style={{
            textAlign: "center",
            marginBottom: 22,
            color: colors.white,
          }}
        >
          Our Services
        </h2>

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 18,
          }}
        >
          {services.map((service) => (
            <div
              key={service.title}
              style={{
                background: colors.cream,
                color: colors.darkText,
                border: "1px solid #E3DCCB",
                borderRadius: 18,
                padding: 25,
                boxShadow: "0 5px 20px #00000012",
              }}
            >
              <div
                style={{
                  fontSize: 32,
                  marginBottom: 14,
                }}
              >
                {service.icon}
              </div>

              <h3
                style={{
                  margin: "0 0 10px",
                  color: colors.darkText,
                }}
              >
                {service.title}
              </h3>

              <p
                style={{
                  color: colors.mutedText,
                  lineHeight: 1.6,
                }}
              >
                {service.description}
              </p>
            </div>
          ))}
        </section>
      </main>

      {/* FOOTER */}
      <footer
        style={{
          textAlign: "center",
          padding: 24,
          color: colors.accent,
          fontSize: 13,
        }}
      >
        ASARTUN DATA LINK · Nothing is Impossible
      </footer>
    </div>
  );
}
