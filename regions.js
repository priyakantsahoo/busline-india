import { metros } from "./metro.js";
const odisha = `Bhubaneswar 85.82 20.30 3 R r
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
Kharagpur 87.32 22.34 2 B r
Kolkata 88.36 22.57 4 B l
Jamshedpur 86.20 22.80 3 B r
Ranchi 85.31 23.34 3 R r
Raipur 81.63 21.25 3 B r
Visakhapatnam 83.22 17.69 4 B r
Srikakulam 83.89 18.30 2 R r
Jagdalpur 82.03 19.08 2 R l
Digha 87.51 21.63 1 T r
Similipal 86.32 21.94 1 T l
Deogarh 84.73 21.54 1 R l
Chandipur 87.02 21.44 1 T b
Daringbadi 84.12 19.91 1 T l
Bilaspur 82.14 22.08 2 R l
Chaibasa 85.81 22.55 1 R l`;
const bengal = `Kolkata 88.36 22.57 4 B r
Bardhaman 87.86 23.24 2 R l
Durgapur 87.31 23.52 3 B l
Asansol 86.98 23.68 3 B l
Kolaghat 87.87 22.43 1 R b
Kharagpur 87.32 22.34 2 B l
Barasat 88.48 22.72 2 R r
Krishnanagar 88.50 23.40 2 R r
Haldia 88.06 22.06 2 B r
Digha 87.51 21.63 2 T b
Bishnupur 87.32 23.07 1 T l
Bankura 87.07 23.23 2 R l
Purulia 86.37 23.33 2 R l
Bolpur 87.69 23.67 2 T r
Berhampore 88.27 24.10 2 B r
Bongaon 88.83 23.04 2 B r
Diamond_Harbour 88.19 22.19 1 T r
Jhargram 86.99 22.45 1 R l
Mandarmani 87.71 21.67 1 T r
Chandannagar 88.36 22.87 2 R l
Katwa 88.13 23.65 1 B r
Suri 87.53 23.91 1 R l
Basirhat 88.88 22.66 2 B r
Canning 88.67 22.31 1 T r`;
const jharkhand = `Ranchi 85.31 23.34 4 R r
Ramgarh 85.51 23.63 2 B r
Bokaro 86.15 23.67 3 B b
Dhanbad 86.43 23.80 3 B r
Khunti 85.28 23.08 1 R l
Jamshedpur 86.20 22.80 3 B r
Lohardaga 84.68 23.43 2 R l
Netarhat 84.27 23.47 1 T l
Gumla 84.54 23.04 2 R l
Simdega 84.50 22.62 2 R l
Chaibasa 85.81 22.55 2 B l
Ghatshila 86.47 22.59 1 T r
Hazaribagh 85.37 23.99 2 R l
Koderma 85.59 24.47 2 B r
Giridih 86.30 24.19 2 B l
Deoghar 86.70 24.49 2 T r
Dumka 87.25 24.27 2 R r
Godda 87.21 24.83 1 R r
Jamtara 86.80 23.96 1 R r
Chatra 84.87 24.21 1 R l
Daltonganj 84.07 24.04 2 B l
Latehar 84.50 23.74 1 R l
Betla 84.19 23.89 1 T r
Patratu 85.30 23.66 1 T l`;
const central = `Raipur 81.63 21.25 4 B r
Bhilai 81.38 21.21 3 B b
Rajnandgaon 81.03 21.10 2 R l
Dongargarh 80.76 21.19 1 T l
Bhatapara 81.94 21.74 2 R r
Bilaspur 82.14 22.08 3 B r
Dhamtari 81.55 20.71 2 R l
Kanker 81.49 20.27 2 B l
Mahasamund 82.10 21.11 2 B r
Sirpur 82.18 21.35 1 T r
Kawardha 81.25 22.01 2 R l
Bemetara 81.54 21.72 1 R l
Korba 82.75 22.35 3 B r
Champa 82.65 22.03 2 B r
Raigarh 83.40 21.90 2 B r
Balod 81.20 20.73 1 R l
Gariaband 82.06 20.63 1 R r
Rajim 81.88 20.96 1 T r
Achanakmar 81.83 22.45 1 T l
Mungeli 81.68 22.07 1 R l
Sarangarh 83.08 21.59 1 R r
Barnawapara 82.43 21.42 1 T r`;
const andhra = `Visakhapatnam 83.22 17.69 4 B r
Anakapalle 83.00 17.69 2 R l
Tuni 82.55 17.36 2 B l
Kakinada 82.24 16.99 3 B r
Vizianagaram 83.40 18.11 2 B l
Srikakulam 83.89 18.30 2 R r
Kothavalasa 83.18 17.89 1 R l
Araku 82.88 18.33 2 T l
Bheemunipatnam 83.45 17.89 1 T r
Bobbili 83.36 18.57 2 R r
Parvathipuram 83.42 18.78 2 B l
Palasa 84.42 18.77 2 B r
Tekkali 84.23 18.61 1 R r
Salur 83.21 18.52 1 R l
Paderu 82.67 18.08 1 T l
Narsipatnam 82.61 17.67 2 R l
Rajahmundry 81.78 17.00 3 B l
Samalkot 82.17 17.05 1 R l
Amalapuram 82.00 16.58 2 R b
Annavaram 82.40 17.28 1 T b
Chintapalle 82.35 17.87 1 T l
Sileru 81.73 17.99 1 T l`;
const bihar = `Patna 85.14 25.61 4 B r
Hajipur 85.21 25.69 2 R r
Muzaffarpur 85.39 26.12 3 B r
Sitamarhi 85.49 26.59 2 T r
Jehanabad 84.99 25.21 2 R l
Gaya 85.00 24.80 3 B l
Arrah 84.67 25.56 2 R l
Buxar 83.98 25.56 2 B l
Chapra 84.75 25.78 2 R l
Siwan 84.36 26.22 2 R l
Motihari 84.91 26.65 2 B l
Darbhanga 85.89 26.15 3 B r
Madhubani 86.07 26.35 2 R r
Samastipur 85.78 25.86 2 B r
Begusarai 86.13 25.42 2 B r
Munger 86.47 25.38 2 R r
Bhagalpur 86.98 25.25 3 B r
Bihar_Sharif 85.52 25.20 2 R r
Rajgir 85.42 25.03 2 T r
Bodh_Gaya 84.99 24.70 1 T b
Sasaram 84.02 24.95 2 T l
Aurangabad 84.37 24.75 2 R l
Nawada 85.54 24.88 1 R r
Lakhisarai 86.09 25.17 1 R r`;
function region(id, name, source, river) {
  const rows = source.split("\n").map((l) => l.split(" "));
  const [, lon, lat] = rows[0];
  const dx = id === "odisha" ? 104 : 111 * Math.cos((lat * Math.PI) / 180);
  const project = (a, b) => [(a - lon) * dx, (lat - b) * 111];
  const cities = rows.map(([town, a, b, size, type, label], id) => {
    const [x, y] = project(a, b);
    return {
      id,
      name: town.replaceAll("_", " "),
      x,
      y,
      size: +size,
      type,
      label,
    };
  });
  return {
    id,
    name,
    cities,
    river: river.map((p) => project(...p)),
    key: id === "odisha" ? "odisha1" : "busline." + id,
  };
}
export const regions = [
  region("odisha", "Odisha", odisha, []),
  region("bengal", "West Bengal", bengal, [
    [88.14, 24.5],
    [88.1, 23.65],
    [88.37, 23.4],
    [88.3, 22.85],
    [88.34, 22.56],
    [88.1, 22.27],
    [88.03, 21.7],
  ]),
  region("jharkhand", "Jharkhand", jharkhand, [
    [84.6, 23.8],
    [85.2, 23.71],
    [85.55, 23.62],
    [85.86, 23.77],
    [86.16, 23.69],
    [86.56, 23.6],
    [87.4, 23.4],
  ]),
  region("andhra", "Coastal Andhra", andhra, [
    [81.4, 17.7],
    [81.65, 17.3],
    [81.75, 17],
    [81.91, 16.8],
    [82.19, 16.68],
    [82.31, 16.73],
  ]),
  region("central", "Chhattisgarh", central, [
    [81.92, 20.14],
    [81.65, 20.62],
    [81.88, 20.96],
    [82.13, 21.19],
    [82.2, 21.39],
    [82.66, 21.7],
    [83.24, 21.64],
    [83.6, 21.52],
  ]),
  region("bihar", "Bihar", bihar, [
    [83.6, 25.54],
    [84, 25.57],
    [84.48, 25.74],
    [85.14, 25.64],
    [85.61, 25.48],
    [86.12, 25.37],
    [86.37, 25.47],
    [86.96, 25.27],
    [87.6, 25.3],
  ]),
];
for (const [id, name, source, river] of metros)
  regions.push(region(id, name, source, river));
