import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Code2,
  Cpu,
  Globe,
  Menu,
  Shield,
  Smartphone,
  X,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

import heroImage from "../assets/hero-chip.jpg";

export const Route = createFileRoute("/")({
  component: Index,
});

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Portfolio", href: "#portfolio" },
  { label: "Contact", href: "#contact" },
];

const services = [
  {
    icon: Code2,
    title: "Custom Software Development",
    description:
      "Tailored enterprise applications built with modern architectures for scale and maintainability.",
  },
  {
    icon: Cloud,
    title: "Cloud & DevOps Solutions",
    description:
      "Secure cloud infrastructure, CI/CD pipelines, and 24/7 managed services on AWS, Azure & GCP.",
  },
  {
    icon: Shield,
    title: "Cybersecurity Services",
    description:
      "End-to-end security audits, threat monitoring, and compliance-ready protection for your business.",
  },
  {
    icon: Smartphone,
    title: "Mobile & Web Apps",
    description:
      "High-performance cross-platform apps and responsive web experiences that drive engagement.",
  },
  {
    icon: Cpu,
    title: "IT Consulting",
    description:
      "Strategic technology roadmaps, digital transformation, and process optimization for growth.",
  },
  {
    icon: Globe,
    title: "Networking Solutions",
    description:
      "Reliable enterprise networking, server deployment, and infrastructure design for modern offices.",
  },
];

const stats = [
  { value: "12+", label: "Years of IT Excellence" },
  { value: "80+", label: "Technology Experts" },
  { value: "200+", label: "Projects Delivered" },
];

const whyUs = [
  "Coimbatore-based team with global delivery experience",
  "End-to-end project ownership from strategy to support",
  "Agile process with transparent weekly updates",
  "Security-first architecture for every solution",
];

function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/90 backdrop-blur-xl border-b border-border/50 shadow-lg shadow-black/5"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-brand-glow flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="text-background font-bold text-lg font-[Sora]">C</span>
            </div>
            <div className="flex flex-col">
              <span className="font-[Sora] font-bold text-lg leading-none tracking-tight text-foreground">
                CODETHRIVE
              </span>
              <span className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                Infotech
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="relative text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 py-2 group"
              >
                {link.label}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-brand group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          <div className="hidden md:block">
            <a
              href="#contact"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand text-primary-foreground font-semibold text-sm rounded-full hover:bg-brand-glow transition-all duration-300 hover:shadow-lg hover:shadow-brand/25 hover:-translate-y-0.5"
            >
              Contact Us
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-foreground"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <motion.div
        initial={false}
        animate={{
          height: mobileOpen ? "auto" : 0,
          opacity: mobileOpen ? 1 : 0,
        }}
        transition={{ duration: 0.3 }}
        className="md:hidden overflow-hidden bg-background/95 backdrop-blur-xl border-b border-border/50"
      >
        <div className="px-4 py-6 space-y-4">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block text-base font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-6 py-3 bg-brand text-primary-foreground font-semibold rounded-full"
          >
            Contact Us
          </a>
        </div>
      </motion.div>
    </motion.nav>
  );
}

function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section
      ref={ref}
      id="home"
      className="relative min-h-screen flex items-center pt-20 overflow-hidden"
    >
      {/* Background effects */}
      <div className="absolute inset-0 bg-grid opacity-[0.03]" />
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-brand/10 rounded-full blur-[120px] animate-pulse-glow" />
      <div className="absolute bottom-1/4 -right-32 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[150px]" />

      <motion.div style={{ y, opacity }} className="relative z-10 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Text Content */}
            <div className="order-2 lg:order-1">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-border mb-8"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
                </span>
                <span className="text-xs font-medium text-muted-foreground tracking-wide">
                  Trusted IT Partner in Coimbatore
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="font-[Sora] text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight mb-6 text-foreground"
              >
                Building the Backbone of{" "}
                <span className="text-brand">Modern Enterprise IT</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-xl mb-10"
              >
                Empowering enterprises with secure, scalable, and future-ready
                software solutions. From Coimbatore to the world.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className="flex flex-wrap gap-4"
              >
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-8 py-4 bg-brand text-primary-foreground font-semibold rounded-full hover:bg-brand-glow transition-all duration-300 hover:shadow-xl hover:shadow-brand/25 hover:-translate-y-1"
                >
                  Get Started
                  <ArrowRight className="w-5 h-5" />
                </a>
                <a
                  href="#services"
                  className="inline-flex items-center gap-2 px-8 py-4 border border-border bg-surface/50 text-foreground font-semibold rounded-full hover:bg-surface hover:border-brand/30 transition-all duration-300"
                >
                  Our Services
                </a>
              </motion.div>
            </div>

            {/* Hero Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, x: 50 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="order-1 lg:order-2 relative"
            >
              <div className="relative rounded-3xl overflow-hidden border border-border/50 shadow-2xl shadow-brand/10">
                <img
                  src={heroImage}
                  alt="Futuristic enterprise technology chip representing CodeThrive Infotech solutions"
                  width={1200}
                  height={800}
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
              </div>

              {/* Floating badge */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-6 -left-6 lg:-left-12 bg-surface-elevated border border-border rounded-2xl p-4 shadow-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-brand/10 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-brand" />
                  </div>
                  <div>
                    <div className="font-[Sora] font-bold text-foreground">99.9%</div>
                    <div className="text-xs text-muted-foreground">Uptime Delivered</div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 flex justify-center pt-2"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-brand" />
        </motion.div>
      </motion.div>
    </section>
  );
}

function Stats() {
  return (
    <section className="relative z-20 -mt-16 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="grid md:grid-cols-3 gap-6"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="relative group p-8 rounded-3xl bg-surface-elevated border border-border overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="font-[Sora] text-5xl md:text-6xl font-bold text-gradient-brand mb-3">
                  {stat.value}
                </div>
                <div className="text-lg font-medium text-foreground">{stat.label}</div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Driving measurable outcomes for enterprises across industries.
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="py-24 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-brand/5 rounded-full blur-[150px]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-surface border border-border text-xs font-semibold text-brand uppercase tracking-wider mb-6">
            What We Do
          </span>
          <h2 className="font-[Sora] text-3xl md:text-5xl font-bold mb-6">
            Comprehensive Technology Solutions
          </h2>
          <p className="text-lg text-muted-foreground">
            End-to-end services designed to accelerate your digital transformation
            journey.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, index) => (
            <motion.div
              key={service.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="group p-8 rounded-3xl bg-surface border border-border hover:border-brand/30 transition-all duration-300 hover:shadow-xl hover:shadow-brand/5"
            >
              <div className="w-14 h-14 rounded-2xl bg-brand/10 flex items-center justify-center mb-6 group-hover:bg-brand/20 transition-colors duration-300">
                <service.icon className="w-7 h-7 text-brand" />
              </div>
              <h3 className="font-[Sora] text-xl font-bold mb-3 text-foreground">
                {service.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {service.description}
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-brand opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Learn more <ArrowRight className="w-4 h-4" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-surface border border-border text-xs font-semibold text-brand uppercase tracking-wider mb-6">
              Why CodeThrive
            </span>
            <h2 className="font-[Sora] text-3xl md:text-5xl font-bold mb-6 leading-tight">
              Engineering Excellence from{" "}
              <span className="text-gradient-brand">Coimbatore</span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8">
              We combine deep technical expertise with a relentless focus on
              business outcomes. Our team architects, builds, and supports
              mission-critical systems that power modern enterprises.
            </p>

            <div className="space-y-4">
              {whyUs.map((item, index) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="flex items-start gap-4"
                >
                  <div className="w-6 h-6 rounded-full bg-brand/10 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-brand" />
                  </div>
                  <p className="text-foreground font-medium">{item}</p>
                </motion.div>
              ))}
            </div>

            <a
              href="#contact"
              className="inline-flex items-center gap-2 mt-10 px-8 py-4 bg-brand text-primary-foreground font-semibold rounded-full hover:bg-brand-glow transition-all duration-300 hover:shadow-xl hover:shadow-brand/25"
            >
              Start Your Project
              <ArrowRight className="w-5 h-5" />
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4 mt-12">
                <div className="p-6 rounded-3xl bg-surface border border-border">
                  <div className="font-[Sora] text-3xl font-bold text-brand mb-2">24/7</div>
                  <div className="text-sm text-muted-foreground">Support & Monitoring</div>
                </div>
                <div className="p-6 rounded-3xl bg-surface border border-border">
                  <div className="font-[Sora] text-3xl font-bold text-brand mb-2">100%</div>
                  <div className="text-sm text-muted-foreground">Client-Centric Approach</div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-6 rounded-3xl bg-surface border border-border">
                  <div className="font-[Sora] text-3xl font-bold text-brand mb-2">Agile</div>
                  <div className="text-sm text-muted-foreground">Delivery Methodology</div>
                </div>
                <div className="p-6 rounded-3xl bg-surface border border-border">
                  <div className="font-[Sora] text-3xl font-bold text-brand mb-2">Secure</div>
                  <div className="text-sm text-muted-foreground">By Design</div>
                </div>
              </div>
            </div>

            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-brand/5 rounded-full blur-[120px]" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section id="contact" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-surface-elevated to-surface border border-border p-12 md:p-20"
        >
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand/10 rounded-full blur-[150px] -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/3" />

          <div className="relative z-10 text-center max-w-3xl mx-auto">
            <h2 className="font-[Sora] text-3xl md:text-5xl lg:text-6xl font-bold mb-6">
              Ready to <span className="text-gradient-brand">Thrive</span> in the
              Digital Age?
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
              Let&apos;s discuss how CodeThrive Infotech can accelerate your
              business with tailored technology solutions.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="mailto:hello@codethrive.in"
                className="inline-flex items-center gap-2 px-8 py-4 bg-brand text-primary-foreground font-semibold rounded-full hover:bg-brand-glow transition-all duration-300 hover:shadow-xl hover:shadow-brand/25 hover:-translate-y-1"
              >
                <Mail className="w-5 h-5" />
                hello@codethrive.in
              </a>
              <a
                href="tel:+919876543210"
                className="inline-flex items-center gap-2 px-8 py-4 border border-border bg-surface/50 text-foreground font-semibold rounded-full hover:bg-surface hover:border-brand/30 transition-all duration-300"
              >
                <Phone className="w-5 h-5" />
                +91 98765 43210
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/50 bg-surface/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-brand-glow flex items-center justify-center">
                <span className="text-background font-bold text-lg font-[Sora]">C</span>
              </div>
              <div className="flex flex-col">
                <span className="font-[Sora] font-bold text-lg leading-none tracking-tight text-foreground">
                  CODETHRIVE
                </span>
                <span className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                  Infotech
                </span>
              </div>
            </Link>
            <p className="text-muted-foreground max-w-sm mb-6">
              Delivering reliable software, cloud, and IT solutions that drive
              business success. Based in Coimbatore, serving clients globally.
            </p>
            <div className="flex items-start gap-3 text-muted-foreground">
              <MapPin className="w-5 h-5 shrink-0 text-brand mt-0.5" />
              <span>
                Saravanampatti, Coimbatore,
                <br />
                Tamil Nadu, India - 641035
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-[Sora] font-bold text-foreground mb-6">Quick Links</h4>
            <ul className="space-y-3">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-muted-foreground hover:text-brand transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-[Sora] font-bold text-foreground mb-6">Services</h4>
            <ul className="space-y-3 text-muted-foreground">
              <li>Custom Software</li>
              <li>Cloud Solutions</li>
              <li>Cybersecurity</li>
              <li>Mobile & Web Apps</li>
              <li>IT Consulting</li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-border/50 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} CodeThrive Infotech. All rights
            reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-sm text-muted-foreground hover:text-brand transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="text-sm text-muted-foreground hover:text-brand transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Navigation />
      <main>
        <Hero />
        <Stats />
        <Services />
        <About />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
