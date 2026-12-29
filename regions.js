import { landmarks } from "./terrain.js";
// All layers share a local kilometre grid centred on the first city.
function region(id, name, groups) {
  const cities = [];
  const states = Object.keys(groups);
  const [, lon, lat] = Object.values(groups)[0].split(" ");
  const dx = id === "east" ? 104 : 111 * Math.cos((lat * Math.PI) / 180);
  const project = (a, b) => ({ x: (a - lon) * dx, y: (lat - b) * 111 });
  for (const [state, rows] of Object.entries(groups)) {
    for (const row of rows.split("\n")) {
      const [town, a, b, size, type, label] = row.split(" ");
      cities.push({
        id: cities.length,
        name: town.replaceAll("_", " "),
        state,
        ...project(a, b),
        size: +size,
        type,
        label,
      });
    }
  }
  return {
    id,
    name,
    states,
    cities,
    key: "busline.atlas." + id,
    features: landmarks(id, project),
  };
}
export const regions = [
  region("east", "Eastern India", {
    Odisha: `Bhubaneswar 85.82 20.30 3 R r
Cuttack 85.88 20.47 3 B r
Bhadrak 86.50 21.06 2 R r
Balasore 86.93 21.49 2 B r
Angul 85.10 20.84 2 B l
Sambalpur 83.97 21.47 3 B l
Balugaon 85.17 19.73 1 R l
Berhampur 84.79 19.31 3 B l
Puri 85.82 19.81 2 T b
Konark 86.09 19.89 1 T r
Paradip 86.62 20.31 2 B r
Kendrapara 86.42 20.50 1 R r
Jajpur 86.34 20.85 1 B r
Dhenkanal 85.60 20.66 1 R l
Rourkela 84.85 22.26 3 B r
Jharsuguda 84.0 21.86 2 B l
Keonjhar 85.58 21.63 2 R r
Baripada 86.73 21.93 2 R r
Bargarh 83.62 21.33 1 R l
Boudh 84.32 20.84 1 R l
Nayagarh 85.10 20.13 1 R l
Phulbani 84.23 20.48 1 R l
Balangir 83.49 20.71 2 B l
Bhawanipatna 83.16 19.91 2 R l
Rayagada 83.42 19.17 2 B l
Koraput 82.71 18.81 1 T l
Gopalpur 84.91 19.26 1 T r
Similipal 86.32 21.94 1 T l
Deogarh 84.73 21.54 1 R l
Chandipur 87.02 21.44 1 T b
Daringbadi 84.12 19.91 1 T l`,
    "West Bengal": `Kharagpur 87.32 22.34 2 B l
Kolkata 88.36 22.57 4 B r
Digha 87.51 21.63 2 T b
Haldia 88.06 22.06 2 B r
Durgapur 87.31 23.52 3 B l
Asansol 86.98 23.68 3 B l
Bardhaman 87.86 23.24 2 R l
Purulia 86.37 23.33 2 R l
Bolpur 87.69 23.67 2 T r
Krishnanagar 88.50 23.40 2 R r
Berhampore 88.27 24.10 2 B r
Canning 88.67 22.31 1 T r`,
    Jharkhand: `Jamshedpur 86.20 22.80 3 B r
Ranchi 85.31 23.34 4 R r
Chaibasa 85.81 22.55 2 B l
Dhanbad 86.43 23.80 3 B r
Bokaro 86.15 23.67 3 B b
Deoghar 86.70 24.49 2 T r
Hazaribagh 85.37 23.99 2 R l
Gumla 84.54 23.04 2 R l
Daltonganj 84.07 24.04 2 B l
Netarhat 84.27 23.47 1 T l
Dumka 87.25 24.27 2 R r`,
    Bihar: `Patna 85.14 25.61 4 B r
Gaya 85.00 24.80 3 B l
Bodh_Gaya 84.99 24.70 1 T b
Muzaffarpur 85.39 26.12 3 B r
Bhagalpur 86.98 25.25 3 B r
Munger 86.47 25.38 2 R r
Rajgir 85.42 25.03 2 T r
Darbhanga 85.89 26.15 3 B r
Begusarai 86.13 25.42 2 B r
Sasaram 84.02 24.95 2 T l
Arrah 84.67 25.56 2 R l
Buxar 83.98 25.56 2 B l`,
  }),
  region("north", "Northern India", {
    Delhi: `Delhi 77.21 28.61 4 B r`,
    Haryana: `Gurugram 77.03 28.46 3 B l
Sonipat 77.02 28.99 2 R l
Panipat 76.96 29.39 3 B l
Karnal 76.99 29.69 2 B r
Ambala 76.78 30.38 2 B r
Hisar 75.72 29.15 3 R l
Rohtak 76.61 28.90 3 R l
Faridabad 77.31 28.41 3 B r
Rewari 76.62 28.20 2 R l
Kurukshetra 76.84 29.97 2 T l`,
    Punjab: `Amritsar 74.87 31.63 4 T l
Ludhiana 75.86 30.90 4 B l
Jalandhar 75.58 31.33 3 B r
Patiala 76.40 30.34 2 R l
Bathinda 74.94 30.21 3 B l
Pathankot 75.65 32.26 2 R r`,
    "Uttar Pradesh": `Noida 77.39 28.54 3 R r
Ghaziabad 77.45 28.67 3 R r
Meerut 77.71 28.98 3 B r
Mathura 77.67 27.49 2 T l
Agra 78.01 27.18 4 T r
Aligarh 78.08 27.90 3 R r
Lucknow 80.95 26.85 4 R r
Kanpur 80.33 26.45 4 B l
Bareilly 79.43 28.37 3 B r
Moradabad 78.77 28.83 3 B r
Saharanpur 77.55 29.97 3 R l
Ayodhya 82.20 26.79 2 T r
Varanasi 82.97 25.32 4 T r
Prayagraj 81.85 25.44 3 R l`,
    Uttarakhand: `Dehradun 78.03 30.32 3 R l
Haridwar 78.16 29.95 2 T r
Rishikesh 78.30 30.09 2 T r
Nainital 79.46 29.38 2 T r
Haldwani 79.52 29.22 2 B r
Almora 79.66 29.59 1 T r`,
  }),
  region("west", "Western India", {
    Maharashtra: `Mumbai 72.88 19.08 4 B l
Thane 72.98 19.22 3 R r
Kalyan 73.13 19.24 3 R r
Navi_Mumbai 73.03 19.03 3 B r
Matheran 73.27 18.98 1 T r
Lonavala 73.41 18.75 2 T l
Pune 73.86 18.52 4 B r
Alibag 72.87 18.64 2 T l
Nashik 73.79 20.00 3 B r
Ratnagiri 73.31 16.99 2 T l
Kolhapur 74.24 16.70 3 B r
Satara 74.00 17.68 3 B r
Mahabaleshwar 73.66 17.93 2 T l
Jalgaon 75.56 21.01 3 B r
Sambhajinagar 75.34 19.88 3 R r`,
    Gujarat: `Vapi 72.91 20.37 2 B r
Surat 72.83 21.17 4 B l
Ahmedabad 72.57 23.02 4 B r
Vadodara 73.18 22.31 3 R r
Rajkot 70.8 22.30 3 B l
Bhuj 69.67 23.25 2 T l
Dwarka 68.97 22.24 2 T l
Junagadh 70.46 21.52 2 R l
Bhavnagar 72.15 21.76 2 B l
Jamnagar 70.07 22.47 3 B l`,
    Rajasthan: `Udaipur 73.71 24.59 3 T r
Jaipur 75.79 26.91 4 T r
Jodhpur 73.02 26.24 3 B r
Bikaner 73.31 28.02 3 R r
Ajmer 74.64 26.45 2 T r
Jaisalmer 70.91 26.91 2 T l
Barmer 71.40 25.75 2 B l
Kota 75.86 25.18 3 R r`,
    Goa: `Panaji 73.83 15.49 2 T l
Margao 73.96 15.27 2 B r
Mapusa 73.81 15.59 1 R r`,
  }),
  region("south", "Southern India", {
    Karnataka: `Bengaluru 77.59 12.97 4 B r
Ramanagara 77.28 12.72 2 R l
Mandya 76.90 12.52 2 B l
Mysuru 76.64 12.30 3 T l
Tumakuru 77.10 13.34 3 B l
Kolar 78.13 13.14 2 B r
Nandi_Hills 77.68 13.37 1 T l
Hassan 76.10 13.01 2 B l
Madikeri 75.74 12.42 1 T l
Mangaluru 74.85 12.91 3 B l
Shivamogga 75.57 13.93 2 R l
Hubballi 75.13 15.36 3 B l
Hampi 76.46 15.33 1 T r`,
    "Tamil Nadu": `Chennai 80.27 13.08 4 B r
Hosur 77.82 12.74 3 B r
Krishnagiri 78.21 12.52 2 B r
Vellore 79.13 12.92 3 B l
Kanchipuram 79.70 12.84 2 T l
Mahabalipuram 80.19 12.62 2 T r
Coimbatore 76.96 11.02 3 B l
Ooty 76.70 11.41 2 T l
Salem 78.15 11.66 3 B r
Madurai 78.12 9.93 3 T r
Tiruchirappalli 78.7 10.79 3 R r
Thanjavur 79.14 10.79 2 T r
Kanyakumari 77.54 8.09 2 T r
Tirunelveli 77.69 8.73 2 R r`,
    Kerala: `Kochi 76.27 9.93 3 B l
Kozhikode 75.78 11.26 3 B l
Kannur 75.37 11.87 2 R l
Thrissur 76.21 10.52 2 R l
Alappuzha 76.34 9.49 2 T l
Munnar 77.06 10.09 1 T r
Thiruvananthapuram 76.94 8.52 3 R l`,
    "Andhra Pradesh": `Anantapur 77.60 14.68 2 R r
Kadapa 78.82 14.47 2 B r
Nellore 79.99 14.44 3 B r
Kurnool 78.04 15.83 3 R r
Tirupati 79.42 13.63 3 T l
Chittoor 79.10 13.22 2 R l
Vijayawada 80.65 16.51 4 B r
Guntur 80.44 16.31 3 B l`,
  }),
  region("central", "Central India", {
    Maharashtra: `Nagpur 79.09 21.15 4 B r
Wardha 78.60 20.75 2 R l
Amravati 77.75 20.93 3 B l
Chandrapur 79.3 19.96 2 B r
Akola 77.0 20.71 2 R l
Nanded 77.3 19.15 3 T l
Gondia 80.19 21.46 2 R r
Bhandara 79.65 21.17 1 R r
Tadoba 79.33 20.24 1 T r`,
    "Madhya Pradesh": `Bhopal 77.41 23.26 4 R l
Indore 75.86 22.72 4 B l
Ujjain 75.78 23.18 3 T l
Jabalpur 79.94 23.18 3 B r
Chhindwara 78.94 22.06 2 R l
Seoni 79.55 22.08 2 R r
Pachmarhi 78.43 22.47 1 T l
Itarsi 77.76 22.61 2 B l
Sagar 78.74 23.84 2 R r
Kanha 80.62 22.33 1 T r`,
    Chhattisgarh: `Raipur 81.63 21.25 4 B r
Bhilai 81.38 21.21 3 B b
Rajnandgaon 81.03 21.10 2 R l
Dhamtari 81.55 20.71 2 R l
Kanker 81.49 20.27 2 B l
Bilaspur 82.14 22.08 3 B r
Jagdalpur 82.03 19.08 2 R l
Raigarh 83.40 21.90 2 B r
Korba 82.75 22.35 3 B r
Sirpur 82.18 21.35 1 T r`,
    Telangana: `Hyderabad 78.49 17.39 4 B r
Adilabad 78.53 19.67 2 R l
Mancherial 79.46 18.87 2 B r
Nizamabad 78.09 18.67 3 B l
Warangal 79.59 17.97 3 B r
Karimnagar 79.13 18.44 3 B r
Medchal 78.48 17.63 2 R l
Yadadri 78.95 17.59 1 T r
Nalgonda 79.27 17.06 2 R r`,
  }),
  region("northeast", "Northeast India", {
    Assam: `Guwahati 91.74 26.14 4 B l
Nalbari 91.44 26.44 2 R l
Barpeta 91.0 26.32 2 B l
Tezpur 92.80 26.63 2 R r
Dhubri 89.98 26.02 2 B l
Goalpara 90.62 26.17 2 R l
Nagaon 92.68 26.35 2 B r
Kaziranga 93.35 26.58 1 T t
Jorhat 94.20 26.75 3 B r
Majuli 94.17 26.96 1 T t
Dibrugarh 94.91 27.47 3 B r
Tinsukia 95.36 27.49 2 R r
Silchar 92.79 24.83 3 B r
Haflong 93.02 25.17 1 T l
Bongaigaon 90.56 26.48 2 B l`,
    Meghalaya: `Shillong 91.89 25.57 3 R r
Sohra 91.73 25.27 1 T l
Tura 90.22 25.51 2 R l
Dawki 92.01 25.19 1 T r
Jowai 92.2 25.45 2 B r
Nongstoin 91.26 25.52 1 R l`,
    "Arunachal Pradesh": `Itanagar 93.62 27.08 3 R l
Tawang 91.86 27.59 2 T l
Bomdila 92.42 27.26 1 T l
Ziro 93.83 27.59 1 T r
Pasighat 95.33 28.07 2 B r
Roing 95.84 28.14 1 R r
Tezu 96.16 27.92 1 R r`,
    Nagaland: `Dimapur 93.73 25.91 3 B l
Kohima 94.11 25.67 2 R r
Mokokchung 94.52 26.32 2 R r
Mon 95.1 26.72 1 T r
Wokha 94.27 26.10 1 R r`,
  }),
];
