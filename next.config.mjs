const securityHeaders = [
  // Evita que el panel se pueda incrustar en un iframe (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Impide que el navegador "adivine" tipos MIME.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No filtrar la URL completa hacia sitios externos.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // La experiencia no necesita permisos sensibles del dispositivo.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
