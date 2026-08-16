import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/podcasts", label: "Podcasts" },
    { href: "/album", label: "Álbum" },
    { href: "/Documentos", label: "Acervo" },
    { href: "/sobre", label: "Sobre" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 bg-red-800 border-b border-red-800 z-50 shadow-lg">
      <div className="container flex items-center justify-between h-20">

        {/* Logo */}
        <Link href="/">
          <div className="flex items-center gap-4 cursor-pointer group">

            <img
              src="/img/logo.webp"
              alt="Saberes Indígenas"
              className="h-14 md:h-16 w-auto object-contain rounded-xl group-hover:opacity-90 transition-opacity"
            />

            <div className="flex flex-col leading-tight">
              <span className="text-white font-serif font-bold text-xl md:text-2xl">
                Saberes Indígenas na Escola
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <div className="text-white/90 hover:text-white transition-colors font-medium cursor-pointer text-lg">
                {link.label}
              </div>
            </Link>
          ))}
        </div>

        {/* Auth Section */}
        <div className="hidden md:flex items-center gap-4">
          {user?.id && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => logout()}
              className="bg-white text-red-700 hover:bg-green-50"
            >
              Sair
            </Button>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 text-white"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? (
            <X className="w-7 h-7" />
          ) : (
            <Menu className="w-7 h-7" />
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-green-600 bg-green-700">
          <div className="container py-4 flex flex-col gap-4">

            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <div
                  className="text-white/90 hover:text-white transition-colors font-medium cursor-pointer text-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </div>
              </Link>
            ))}

            <div className="border-t border-green-600 pt-4 flex flex-col gap-2">

              <Link href="/login">
                <div
                  className="text-white/90 hover:text-white transition-colors font-medium cursor-pointer text-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Painel Admin
                </div>
              </Link>

              {user?.id && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-white text-green-700 hover:bg-green-50"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                >
                  Sair
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}