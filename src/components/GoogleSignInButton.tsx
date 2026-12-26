interface GoogleSignInButtonProps {
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  onClick: () => void;
}

export function GoogleSignInButton({
  label = 'Continue with Google',
  loading = false,
  disabled = false,
  fullWidth = true,
  onClick,
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className={`${
        fullWidth ? 'w-full' : ''
      } inline-flex items-center justify-center gap-3 min-h-[46px] px-5 py-2.5 bg-white text-[#1F1F1F] text-sm font-medium border border-[#747775]/45 rounded-full shadow-[0_1px_2px_rgba(60,64,67,0.08)] hover:bg-[#F8F9FA] hover:border-[#747775]/75 hover:shadow-[0_1px_3px_rgba(60,64,67,0.14)] active:bg-[#EFEFEF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4285F4] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>{loading ? 'Connecting to Google…' : label}</span>
    </button>
  );
}
