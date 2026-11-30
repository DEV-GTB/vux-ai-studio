import { useState, useEffect } from 'react'

export function Logo({ className = 'h-8 w-8', title = 'VUX AI', animated = true }) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className={`${className} relative inline-flex items-center justify-center overflow-hidden rounded-xl`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={title}
      role="img"
      aria-label={title}
      style={{
        background: 'linear-gradient(135deg, #677AE5 0%, #6F65C6 100%)',
        boxShadow: isHovered
          ? '0 0 30px rgba(103, 122, 229, 0.6), 0 0 60px rgba(111, 101, 198, 0.3)'
          : '0 0 15px rgba(103, 122, 229, 0.3)',
        transition: 'box-shadow 0.3s ease, transform 0.3s ease',
        transform: isHovered ? 'scale(1.05)' : 'scale(1)',
      }}
    >
      <img
        src="/vux-logo.png"
        alt={title}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center center',
          transform: isHovered ? 'scale(1.1)' : 'scale(1)',
          transition: 'transform 0.3s ease',
        }}
        loading="eager"
      />
      {animated && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, rgba(103,122,229,0.15) 0%, rgba(111,101,198,0.15) 100%)',
            opacity: isHovered ? 1 : 0,
            transition: 'opacity 0.3s ease',
          }}
        />
      )}
    </div>
  )
}

export default Logo