export function Footer() {
  return (
    <footer className="mt-24 border-t border-sand bg-bone">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-sm text-ink/70 sm:flex-row sm:justify-between">
        <p>&copy; {new Date().getFullYear()} Eggersmann USA</p>
        <p>
          Questions? <a className="underline" href="mailto:info@eggersmannusa.com">info@eggersmannusa.com</a>
        </p>
      </div>
    </footer>
  );
}
