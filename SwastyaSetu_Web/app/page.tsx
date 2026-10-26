import AdminShowcase from "@/components/AdminShowcase";
import AppsShowcase from "@/components/AppsShowcase";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import PhoneShowcase from "@/components/PhoneShowcase";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export default function Home() {
  return (
    <main>
      <SiteHeader />
      <Hero />
      <PhoneShowcase />
      <AppsShowcase />
      <AdminShowcase />
      <HowItWorks />
      <SiteFooter />
    </main>
  );
}
