// Exam notes for map points, and extra major dams.
import D from './rivers-data.js';
const add=(list,t)=>t.trim().split('\n').forEach(l=>{const [n,lat,lon,where]=l.split('|');if(!list.some(p=>p[0]===n))list.push([n,'DAM',+lon,+lat,where])});
add(D.in_.p,`Indira Sagar|22.28|76.47|Narmada, Madhya Pradesh
Omkareshwar|22.25|76.15|Narmada, Madhya Pradesh
Ukai dam|21.25|73.59|Tapi, Gujarat
Koyna dam|17.4|73.75|Koyna, Maharashtra
Almatti dam|16.33|75.89|Krishna, Karnataka
Srisailam dam|16.09|78.9|Krishna, Andhra Pradesh and Telangana
Tungabhadra dam|15.26|76.34|Tungabhadra, Karnataka
Rihand dam|24.2|83.0|Rihand, Uttar Pradesh
Pong dam|31.97|75.95|Beas, Himachal Pradesh
Ranjit Sagar|32.44|75.73|Ravi, Punjab
Salal dam|33.14|74.81|Chenab, Jammu & Kashmir
Baglihar dam|33.16|75.33|Chenab, Jammu & Kashmir
Nathpa Jhakri|31.56|77.98|Satluj, Himachal Pradesh
Polavaram|17.27|81.66|Godavari, Andhra Pradesh
Krishna Raja Sagar|12.42|76.57|Kaveri, Karnataka
Mullaperiyar|9.53|77.14|Periyar, Kerala
Bisalpur dam|25.92|75.46|Banas, Rajasthan
Rana Pratap Sagar|24.92|75.58|Chambal, Rajasthan
Bansagar|24.19|81.29|Son, Madhya Pradesh
Gosikhurd|20.87|79.62|Wainganga, Maharashtra
Jayakwadi|19.49|75.37|Godavari, Maharashtra
Ujjani dam|18.07|75.12|Bhima, Maharashtra
Somasila|14.49|79.3|Penner, Andhra Pradesh
Subansiri Lower|27.55|94.26|Subansiri, Arunachal Pradesh and Assam
Farakka Barrage|24.8|87.93|Ganga, West Bengal`);
add(D.wb.p,`Panchet dam|23.68|86.75|Damodar, Jharkhand and West Bengal border`);
export const INFO=Object.fromEntries(`Tehri dam=Tallest dam in India, about 260 m;Run by THDC
Bhakra dam=Gravity dam about 226 m high;Reservoir is Gobind Sagar
Hirakud dam=One of the longest earthen dams;Opened in 1957
Sardar Sarovar=Serves Gujarat, Madhya Pradesh, Maharashtra and Rajasthan;Statue of Unity is nearby
Nagarjuna Sagar=Large masonry dam;Reservoir shared by Andhra Pradesh and Telangana
Mettur dam=Completed in 1934;Forms Stanley Reservoir
Gandhi Sagar=First of the major Chambal valley dams;Reservoir supports many water birds
Idukki dam=Arch dam;Major hydropower source for Kerala
Indira Sagar=India's largest reservoir by storage capacity;Located in Khandwa district
Omkareshwar=Known for a floating solar project;Near the Omkareshwar temple
Ukai dam=Reservoir is Vallabh Sagar;Irrigation and hydropower for south Gujarat
Koyna dam=Reservoir is Shivaji Sagar;Area hit by a major earthquake in 1967
Almatti dam=Part of the Upper Krishna Project;Hydropower and irrigation
Srisailam dam=Lies in the Nallamala hills;Major hydropower project
Tungabhadra dam=Near Hosapete;Upstream of Hampi
Rihand dam=Reservoir is Govind Ballabh Pant Sagar;In Sonbhadra district
Pong dam=Reservoir is Maharana Pratap Sagar;The reservoir is a Ramsar site
Ranjit Sagar=Also called Thein dam;On the Punjab and Jammu & Kashmir border
Salal dam=In Reasi district;Run-of-river hydropower
Baglihar dam=In Ramban district;Disputed by Pakistan under the Indus Waters Treaty
Nathpa Jhakri=1,500 MW run-of-river project;Run by SJVN
Polavaram=A national project;Meant to link Godavari water with the Krishna
Krishna Raja Sagar=In Mandya district;Brindavan Gardens lie below it
Mullaperiyar=Located in Kerala;Operated by Tamil Nadu
Bisalpur dam=In Tonk district;Supplies drinking water to Jaipur
Rana Pratap Sagar=At Rawatbhata;Near the Rajasthan atomic power station
Bansagar=Shared by Madhya Pradesh, Uttar Pradesh and Bihar;Irrigation and power
Gosikhurd=A national project;In Bhandara district
Jayakwadi=At Paithan;Reservoir is Nath Sagar
Ujjani dam=In Solapur district;Important for irrigation
Somasila=In Nellore district;Irrigation project
Subansiri Lower=2,000 MW project;Built by NHPC
Farakka Barrage=Commissioned in 1975;Diverts water to the Hooghly for Kolkata port
Panchet dam=Built by Damodar Valley Corporation;Flood control and power
Massanjore dam=Also called Canada dam;Irrigation for Jharkhand and West Bengal
Maithon dam=Damodar Valley Corporation project;Has an underground power station
Durgapur Barrage=Feeds irrigation canals;Part of the Damodar valley system
Teesta Barrage (Gajoldoba)=Irrigation for North Bengal;Linked to India–Bangladesh water talks
Mukutmanipur dam=Long earthen dam in Bankura;Meets the Kumari river area
Jim Corbett=India's first national park, 1936;Project Tiger was launched here in 1973
Kaziranga=Home of the one-horned rhinoceros;UNESCO World Heritage Site
Manas=UNESCO site on the Bhutan border;Tiger and elephant reserve
Sundarbans=Largest mangrove forest region;Known for the Royal Bengal tiger;UNESCO site
Gir=Only wild home of the Asiatic lion;Dry deciduous forest
Ranthambore=Tiger reserve near the Aravallis;Has a historic fort
Keoladeo=Bharatpur bird sanctuary;UNESCO site and Ramsar wetland
Kanha=Known for the hard-ground barasingha;Inspired Jungle Book settings
Bandhavgarh=High tiger density;Has an ancient fort
Kuno=African cheetahs released in 2022;On the Kuno river
Simlipal=Tiger reserve in Mayurbhanj;Known for melanistic tigers
Periyar=Elephant and tiger reserve;Around the Periyar lake
Silent Valley=Home of the lion-tailed macaque;Rainforest on the Kunthipuzha river
Bandipur=Part of Nilgiri Biosphere Reserve;Tiger reserve
Dachigam=Home of the hangul (Kashmir stag);Near Srinagar
Hemis=Large high-altitude park;Known for snow leopards
Great Himalayan=UNESCO site in Kullu;Western Himalayan wildlife
Keibul Lamjao=World's only floating national park;Home of the sangai deer;On Loktak lake
Namdapha=Has tiger, leopard, snow leopard and clouded leopard;Borders Myanmar
National Chambal=Protects gharial and river dolphin;Shared by three states
Indian Wild Ass=In the Little Rann of Kutch;Last major home of the Indian wild ass
Bhitarkanika=Saltwater crocodiles and mangroves;Gahirmatha turtle nesting is nearby
Mudumalai=Part of Nilgiri Biosphere Reserve;Tiger reserve
Nanda Devi=UNESCO site with Valley of Flowers;High Himalaya
Valley of Flowers=Known for alpine flowers;UNESCO site
Rajaji=Elephant and tiger habitat;Ganga flows through it
Dudhwa=Terai park with swamp deer;Rhinos reintroduced
Valmiki=Only national park in Bihar;On the Nepal border
Betla=In Palamu tiger reserve;Sal forests
Sariska=Tigers reintroduced in 2008;In the Aravallis
Desert=Protects the Great Indian Bustard;Near Jaisalmer
Pench=Tiger reserve shared with Maharashtra;Jungle Book country
Satpura=Hill forests near Pachmarhi;Tiger reserve
Panna=Known for tiger revival;Ken river flows through
Tadoba=Oldest national park in Maharashtra;Tiger reserve
Sanjay Gandhi=Inside Mumbai;Has the Kanheri caves
Indravati=Home of wild water buffalo;Tiger reserve in Bastar
Nagarhole=Also called Rajiv Gandhi National Park;Beside the Kabini river
Eravikulam=Protects the Nilgiri tahr;Anamudi peak is here
Gulf of Mannar=Marine park with coral reefs;Dugong habitat
Papikonda=Godavari cuts through its hills;In the Eastern Ghats
Khangchendzonga=UNESCO mixed heritage site;In Sikkim
Balphakram=In the Garo hills;Deep canyon landscape
Dibru-Saikhowa=Known for feral horses;Near the Brahmaputra
Chilika (Nalabana)=Bird sanctuary in Chilika lake;Ramsar wetland
Vedanthangal=One of India's oldest bird sanctuaries;Water birds nest here
Buxa=Tiger reserve on the Bhutan border;Has Buxa Fort
Jaldapara=One-horned rhinoceros habitat;Torsa river flows through
Gorumara=Rhinoceros and Indian bison;In the Dooars
Neora Valley=Known for the red panda;Dense hill forest
Singalila=Red panda habitat;Sandakphu lies here
Senchal=Among India's oldest sanctuaries;Near Darjeeling
Mahananda=In the Teesta and Mahananda foothills;Elephant habitat
Chapramari=Near Gorumara;Elephant sightings
Raiganj=Also called Kulik bird sanctuary;Asian openbill storks
Ballavpur=Deer park near Santiniketan;Water birds in winter
Bethuadahari=Spotted deer habitat;In Nadia
Bibhutibhushan=Also called Parmadan forest;On the Ichamati river
Sajnekhali=Part of the Sundarbans;Bird life and watchtower
Lothian Island=Mangrove island;Estuarine crocodiles
Haliday Island=Small Sundarbans island;Barking deer`.split('\n').map(l=>{const [n,f]=l.split('=');return [n,f.split(';')]}));
export default D;
