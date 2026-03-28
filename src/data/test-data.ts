import { getDateFromToday } from "../utils/date-helpers";

export interface FlightSearchData {
  origin: string;
  originAirport: string;
  destination: string;
  destinationAirport: string;
  date: Date;
  returnDate?: Date;
  passengers?: number;
  description: string;
}

export const flightRoutes: FlightSearchData[] = [
  {
    origin: "New Delhi",
    originAirport: "DEL",
    destination: "Mumbai",
    destinationAirport: "BOM",
    date: getDateFromToday(1),
    description: "DEL to BOM - Tomorrow",
  },
  {
    origin: "New Delhi",
    originAirport: "DEL",
    destination: "Mumbai",
    destinationAirport: "BOM",
    date: getDateFromToday(7),
    description: "DEL to BOM - 1 week out",
  },
  {
    origin: "New Delhi",
    originAirport: "DEL",
    destination: "Mumbai",
    destinationAirport: "BOM",
    date: getDateFromToday(30),
    description: "DEL to BOM - 30 days out",
  },
];

export const roundTripRoutes: FlightSearchData[] = [
  {
    origin: "New Delhi",
    originAirport: "DEL",
    destination: "Mumbai",
    destinationAirport: "BOM",
    date: getDateFromToday(3),
    returnDate: getDateFromToday(7),
    description: "DEL to BOM - Round trip (3 days out, return 7 days out)",
  },
  {
    origin: "Bangalore",
    originAirport: "BLR",
    destination: "Kolkata",
    destinationAirport: "CCU",
    date: getDateFromToday(5),
    returnDate: getDateFromToday(10),
    description: "BLR to CCU - Round trip (5 days out, return 10 days out)",
  },
];

export const invalidSearchData = {
  emptyOrigin: {
    origin: "",
    destination: "Mumbai",
    description: "Empty origin field",
  },
  emptyDestination: {
    origin: "New Delhi",
    destination: "",
    description: "Empty destination field",
  },
  gibberishInput: {
    origin: "XYZABC123",
    description: "Invalid airport/city name",
  },
};

