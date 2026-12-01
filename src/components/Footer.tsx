interface FooterProps {
  text: string
}

function Footer({ text }: FooterProps) {
  return (
    <footer className="border-t border-line px-5 py-10 text-center text-base text-muted">
      <p>{text}</p>
    </footer>
  )
}

export default Footer
