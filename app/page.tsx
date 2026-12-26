import visits from "@/data/visits.json";
import TravelApp from "@/components/TravelApp";
import type { VisitsData } from "@/lib/types";

export default function Home() {
  return <TravelApp data={visits as VisitsData} />;
}
