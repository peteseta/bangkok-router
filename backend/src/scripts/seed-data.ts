import { DatabaseService } from '../services/database-service';
import { config } from '../config';
import { Station } from '../types';

// Bangkok Transit Station Data
const BANGKOK_STATIONS = {
  bts: {
    sukhumvit: [
      // Northern Extension
      { id: 'N24', name: 'Khu Khot', nameTh: 'คูคต', lat: 13.9800, lng: 100.6358 },
      { id: 'N23', name: 'Yaek Kor Por Aor', nameTh: 'แยก คปอ.', lat: 13.9680, lng: 100.6319 },
      { id: 'N22', name: 'Royal Thai Air Force Museum', nameTh: 'พิพิธภัณฑ์กองทัพอากาศ', lat: 13.9535, lng: 100.6288 },
      { id: 'N21', name: 'Bhumibol Adulyadej Hospital', nameTh: 'โรงพยาบาลภูมิพลอดุลยเดช', lat: 13.9431, lng: 100.6253 },
      { id: 'N20', name: 'Saphan Mai', nameTh: 'สะพานใหม่', lat: 13.9312, lng: 100.6190 },
      { id: 'N19', name: 'Sai Yud', nameTh: 'สายหยุด', lat: 13.9213, lng: 100.6152 },
      { id: 'N18', name: 'Phahon Yothin 59', nameTh: 'พหลโยธิน 59', lat: 13.9103, lng: 100.6108 },
      { id: 'N17', name: 'Wat Phra Sri Mahathat', nameTh: 'วัดพระศรีมหาธาตุ', lat: 13.9015, lng: 100.6015 },
      { id: 'N16', name: '11th Infantry Regiment', nameTh: 'กรมทหารราบที่ 11', lat: 13.8906, lng: 100.5976 },
      { id: 'N15', name: 'Bang Bua', nameTh: 'บางบัว', lat: 13.8821, lng: 100.5947 },
      { id: 'N14', name: 'Royal Forest Department', nameTh: 'กรมป่าไม้', lat: 13.8730, lng: 100.5911 },
      { id: 'N13', name: 'Kasetsart University', nameTh: 'มหาวิทยาลัยเกษตรศาสตร์', lat: 13.8475, lng: 100.5756 },
      { id: 'N12', name: 'Sena Nikhom', nameTh: 'เสนานิคม', lat: 13.8378, lng: 100.5703 },
      { id: 'N11', name: 'Ratchayothin', nameTh: 'รัชโยธิน', lat: 13.8294, lng: 100.5656 },
      { id: 'N10', name: 'Phahon Yothin 24', nameTh: 'พหลโยธิน 24', lat: 13.8208, lng: 100.5617 },
      { id: 'N9', name: 'Ha Yaek Lat Phrao', nameTh: 'ห้าแยกลาดพร้าว', lat: 13.8156, lng: 100.5610 },
      
      // Original Core Line (North)
      { id: 'N8', name: 'Mo Chit', nameTh: 'หมอชิต', lat: 13.8024, lng: 100.5537 },
      { id: 'N7', name: 'Saphan Khwai', nameTh: 'สะพานควาย', lat: 13.7942, lng: 100.5517 },
      { id: 'N6', name: 'Sena Ruam', nameTh: 'เสนาร่วม', lat: 13.7870, lng: 100.5484 }, // Note: Opened in 2023
      { id: 'N5', name: 'Ari', nameTh: 'อารีย์', lat: 13.7797, lng: 100.5444 },
      { id: 'N4', name: 'Sanam Pao', nameTh: 'สนามเป้า', lat: 13.7711, lng: 100.5404 },
      { id: 'N3', name: 'Victory Monument', nameTh: 'อนุสาวรีย์ชัยสมรภูมิ', lat: 13.7628, lng: 100.5375 },
      { id: 'N2', name: 'Phaya Thai', nameTh: 'พญาไท', lat: 13.7567, lng: 100.5339 },
      { id: 'N1', name: 'Ratchathewi', nameTh: 'ราชเทวี', lat: 13.7523, lng: 100.5317 },
      
      // Interchange Station
      { id: 'CEN', name: 'Siam', nameTh: 'สยาม', lat: 13.7460, lng: 100.5341 },
      
      // Original Core Line (East)
      { id: 'E1', name: 'Chit Lom', nameTh: 'ชิดลม', lat: 13.7445, lng: 100.5433 },
      { id: 'E2', name: 'Phloen Chit', nameTh: 'เพลินจิต', lat: 13.7431, lng: 100.5501 },
      { id: 'E3', name: 'Nana', nameTh: 'นานา', lat: 13.7397, lng: 100.5550 },
      { id: 'E4', name: 'Asok', nameTh: 'อโศก', lat: 13.7372, lng: 100.5601 },
      { id: 'E5', name: 'Phrom Phong', nameTh: 'พร้อมพงษ์', lat: 13.7308, lng: 100.5695 },
      { id: 'E6', name: 'Thong Lo', nameTh: 'ทองหล่อ', lat: 13.7244, lng: 100.5788 },
      { id: 'E7', name: 'Ekkamai', nameTh: 'เอกมัย', lat: 13.7191, lng: 100.5850 },
      { id: 'E8', name: 'Phra Khanong', nameTh: 'พระโขนง', lat: 13.7152, lng: 100.5903 },
      { id: 'E9', name: 'On Nut', nameTh: 'อ่อนนุช', lat: 13.7052, lng: 100.6017 },

      // Eastern Extension
      { id: 'E10', name: 'Bang Chak', nameTh: 'บางจาก', lat: 13.6997, lng: 100.6051 },
      { id: 'E11', name: 'Punnawithi', nameTh: 'ปุณณวิถี', lat: 13.6932, lng: 100.6094 },
      { id: 'E12', name: 'Udom Suk', nameTh: 'อุดมสุข', lat: 13.6845, lng: 100.6125 },
      { id: 'E13', name: 'Bang Na', nameTh: 'บางนา', lat: 13.6763, lng: 100.6133 },
      { id: 'E14', name: 'Bearing', nameTh: 'แบริ่ง', lat: 13.6657, lng: 100.6052 },
      { id: 'E15', name: 'Samrong', nameTh: 'สำโรง', lat: 13.6508, lng: 100.6033 },
      { id: 'E16', name: 'Pu Chao', nameTh: 'ปู่เจ้า', lat: 13.6402, lng: 100.5979 },
      { id: 'E17', name: 'Chang Erawan', nameTh: 'ช้างเอราวัณ', lat: 13.6293, lng: 100.5912 },
      { id: 'E18', name: 'Royal Thai Naval Academy', nameTh: 'โรงเรียนนายเรือ', lat: 13.6190, lng: 100.5862 },
      { id: 'E19', name: 'Pak Nam', nameTh: 'ปากน้ำ', lat: 13.6025, lng: 100.5947 },
      { id: 'E20', name: 'Srinagarindra', nameTh: 'ศรีนครินทร์', lat: 13.5960, lng: 100.6026 },
      { id: 'E21', name: 'Phraek Sa', nameTh: 'แพรกษา', lat: 13.5855, lng: 100.6136 },
      { id: 'E22', name: 'Sai Luat', nameTh: 'สายลวด', lat: 13.5750, lng: 100.6159 },
      { id: 'E23', name: 'Kheha', nameTh: 'เคหะฯ', lat: 13.5620, lng: 100.6200 },
    ],
    silom: [
      { id: 'W1', name: 'National Stadium', nameTh: 'สนามกีฬาแห่งชาติ', lat: 13.7464, lng: 100.5291 },
      { id: 'CEN', name: 'Siam', nameTh: 'สยาม', lat: 13.7460, lng: 100.5341 },
      { id: 'S1', name: 'Ratchadamri', nameTh: 'ราชดำริ', lat: 13.7402, lng: 100.5380 },
      { id: 'S2', name: 'Sala Daeng', nameTh: 'ศาลาแดง', lat: 13.7291, lng: 100.5349 },
      { id: 'S3', name: 'Chong Nonsi', nameTh: 'ช่องนนทรี', lat: 13.7238, lng: 100.5280 },
      { id: 'S4', name: 'Saint Louis', nameTh: 'เซนต์หลุยส์', lat: 13.7214, lng: 100.5230 }, // Note: Previously named Suksa Witthaya
      { id: 'S5', name: 'Surasak', nameTh: 'สุรศักดิ์', lat: 13.7188, lng: 100.5186 },
      { id: 'S6', name: 'Saphan Taksin', nameTh: 'สะพานตากสิน', lat: 13.7181, lng: 100.5135 },
      { id: 'S7', name: 'Krung Thon Buri', nameTh: 'กรุงธนบุรี', lat: 13.7258, lng: 100.5097 },
      { id: 'S8', name: 'Wongwian Yai', nameTh: 'วงเวียนใหญ่', lat: 13.7257, lng: 100.4939 },
      { id: 'S9', name: 'Pho Nimit', nameTh: 'โพธิ์นิมิตร', lat: 13.7254, lng: 100.4851 },
      { id: 'S10', name: 'Talat Phlu', nameTh: 'ตลาดพลู', lat: 13.7253, lng: 100.4764 },
      { id: 'S11', name: 'Wutthakat', nameTh: 'วุฒากาศ', lat: 13.7251, lng: 100.4688 },
      { id: 'S12', name: 'Bang Wa', nameTh: 'บางหว้า', lat: 13.7230, lng: 100.4578 },
    ],
    gold: [
      // Note: New Line
      { id: 'G1', name: 'Krung Thon Buri', nameTh: 'กรุงธนบุรี', lat: 13.7258, lng: 100.5097 },
      { id: 'G2', name: 'Charoen Nakhon', nameTh: 'เจริญนคร', lat: 13.7280, lng: 100.5103 },
      { id: 'G3', name: 'Khlong San', nameTh: 'คลองสาน', lat: 13.7335, lng: 100.5085 },
    ],
  },
  mrt: {
    blue: [
      // Note: This line is a loop. The list starts at Tha Phra and runs clockwise.
      { id: 'BL01', name: 'Tha Phra', nameTh: 'ท่าพระ', lat: 13.7340, lng: 100.4746 },
      { id: 'BL02', name: 'Charan 13', nameTh: 'จรัญฯ 13', lat: 13.7431, lng: 100.4697 },
      { id: 'BL03', name: 'Fai Chai', nameTh: 'ไฟฉาย', lat: 13.7516, lng: 100.4651 },
      { id: 'BL04', name: 'Bang Khun Non', nameTh: 'บางขุนนนท์', lat: 13.7634, lng: 100.4646 },
      { id: 'BL05', name: 'Bang Yi Khan', nameTh: 'บางยี่ขัน', lat: 13.7735, lng: 100.4891 },
      { id: 'BL06', name: 'Sirindhorn', nameTh: 'สิรินธร', lat: 13.7844, lng: 100.4952 },
      { id: 'BL07', name: 'Bang Phlat', nameTh: 'บางพลัด', lat: 13.7915, lng: 100.5055 },
      { id: 'BL08', name: 'Bang O', nameTh: 'บางอ้อ', lat: 13.8015, lng: 100.5134 },
      { id: 'BL09', name: 'Bang Pho', nameTh: 'บางโพ', lat: 13.8117, lng: 100.5197 },
      { id: 'BL10', name: 'Tao Poon', nameTh: 'เตาปูน', lat: 13.8058, lng: 100.5303 },
      { id: 'BL11', name: 'Bang Sue', nameTh: 'บางซื่อ', lat: 13.8040, lng: 100.5398 },
      { id: 'BL12', name: 'Kamphaeng Phet', nameTh: 'กำแพงเพชร', lat: 13.8008, lng: 100.5489 },
      { id: 'BL13', name: 'Chatuchak Park', nameTh: 'สวนจตุจักร', lat: 13.8021, lng: 100.5528 },
      { id: 'BL14', name: 'Phahon Yothin', nameTh: 'พหลโยธิน', lat: 13.8123, lng: 100.5613 },
      { id: 'BL15', name: 'Lat Phrao', nameTh: 'ลาดพร้าว', lat: 13.8068, lng: 100.5701 },
      { id: 'BL16', name: 'Ratchadaphisek', nameTh: 'รัชดาภิเษก', lat: 13.7963, lng: 100.5741 },
      { id: 'BL17', name: 'Sutthisan', nameTh: 'สุทธิสาร', lat: 13.7877, lng: 100.5746 },
      { id: 'BL18', name: 'Huai Khwang', nameTh: 'ห้วยขวาง', lat: 13.7788, lng: 100.5750 },
      { id: 'BL19', name: 'Thailand Cultural Centre', nameTh: 'ศูนย์วัฒนธรรมแห่งประเทศไทย', lat: 13.7695, lng: 100.5714 },
      { id: 'BL20', name: 'Phra Ram 9', nameTh: 'พระราม 9', lat: 13.7583, lng: 100.5684 },
      { id: 'BL21', name: 'Phetchaburi', nameTh: 'เพชรบุรี', lat: 13.7505, lng: 100.5641 },
      { id: 'BL22', name: 'Sukhumvit', nameTh: 'สุขุมวิท', lat: 13.7372, lng: 100.5601 },
      { id: 'BL23', name: 'Queen Sirikit National Convention Centre', nameTh: 'ศูนย์การประชุมแห่งชาติสิริกิติ์', lat: 13.7258, lng: 100.5577 },
      { id: 'BL24', name: 'Khlong Toei', nameTh: 'คลองเตย', lat: 13.7225, lng: 100.5518 },
      { id: 'BL25', name: 'Lumphini', nameTh: 'ลุมพินี', lat: 13.7266, lng: 100.5448 },
      { id: 'BL26', name: 'Si Lom', nameTh: 'สีลม', lat: 13.7291, lng: 100.5349 },
      { id: 'BL27', name: 'Sam Yan', nameTh: 'สามย่าน', lat: 13.7335, lng: 100.5298 },
      { id: 'BL28', name: 'Hua Lamphong', nameTh: 'หัวลำโพง', lat: 13.7390, lng: 100.5168 },
      { id: 'BL29', name: 'Wat Mangkon', nameTh: 'วัดมังกร', lat: 13.7431, lng: 100.5090 },
      { id: 'BL30', name: 'Sam Yot', nameTh: 'สามยอด', lat: 13.7468, lng: 100.5020 },
      { id: 'BL31', name: 'Sanam Chai', nameTh: 'สนามไชย', lat: 13.7441, lng: 100.4947 },
      { id: 'BL32', name: 'Itsaraphap', nameTh: 'อิสรภาพ', lat: 13.7423, lng: 100.4851 },
      // Loop completes by connecting BL32 back to BL01
    ],
    purple: [
      { id: 'PP01', name: 'Khlong Bang Phai', nameTh: 'คลองบางไผ่', lat: 13.8967, lng: 100.4144 },
      { id: 'PP02', name: 'Talad Bang Yai', nameTh: 'ตลาดบางใหญ่', lat: 13.8821, lng: 100.4206 },
      { id: 'PP03', name: 'Sam Yaek Bang Yai', nameTh: 'สามแยกบางใหญ่', lat: 13.8741, lng: 100.4357 },
      { id: 'PP04', name: 'Bang Phlu', nameTh: 'บางพลู', lat: 13.8659, lng: 100.4503 },
      { id: 'PP05', name: 'Bang Rak Yai', nameTh: 'บางรักใหญ่', lat: 13.8606, lng: 100.4610 },
      { id: 'PP06', name: 'Bang Rak Noi Tha It', nameTh: 'บางรักน้อย-ท่าอิฐ', lat: 13.8569, lng: 100.4697 },
      { id: 'PP07', name: 'Sai Ma', nameTh: 'ไทรม้า', lat: 13.8553, lng: 100.4795 }, // Corrected Thai Name
      { id: 'PP08', name: 'Phra Nang Klao Bridge', nameTh: 'สะพานพระนั่งเกล้า', lat: 13.8580, lng: 100.4883 },
      { id: 'PP09', name: 'Yaek Nonthaburi 1', nameTh: 'แยกนนทบุรี 1', lat: 13.8596, lng: 100.4996 },
      { id: 'PP10', name: 'Bang Krasor', nameTh: 'บางกระสอ', lat: 13.8595, lng: 100.5097 },
      { id: 'PP11', name: 'Nonthaburi Civic Center', nameTh: 'ศูนย์ราชการนนทบุรี', lat: 13.8601, lng: 100.5165 },
      { id: 'PP12', name: 'Ministry of Public Health', nameTh: 'กระทรวงสาธารณสุข', lat: 13.8488, lng: 100.5222 },
      { id: 'PP13', name: 'Yaek Tiwanon', nameTh: 'แยกติวานนท์', lat: 13.8390, lng: 100.5255 },
      { id: 'PP14', name: 'Wong Sawang', nameTh: 'วงศ์สว่าง', lat: 13.8276, lng: 100.5283 },
      { id: 'PP15', name: 'Bang Son', nameTh: 'บางซ่อน', lat: 13.8159, lng: 100.5298 },
      { id: 'PP16', name: 'Tao Poon', nameTh: 'เตาปูน', lat: 13.8058, lng: 100.5303 },
    ],
    yellow: [
      // Note: New Line
      { id: 'YL01', name: 'Lat Phrao', nameTh: 'ลาดพร้าว', lat: 13.8068, lng: 100.5701 },
      { id: 'YL02', name: 'Phawana', nameTh: 'ภาวนา', lat: 13.7997, lng: 100.5828 },
      { id: 'YL03', name: 'Chok Chai 4', nameTh: 'โชคชัย 4', lat: 13.7981, lng: 100.5907 },
      { id: 'YL04', name: 'Lat Phrao 71', nameTh: 'ลาดพร้าว 71', lat: 13.7970, lng: 100.6001 },
      { id: 'YL05', name: 'Lat Phrao 83', nameTh: 'ลาดพร้าว 83', lat: 13.7925, lng: 100.6116 },
      { id: 'YL06', name: 'Mahat Thai', nameTh: 'มหาดไทย', lat: 13.7865, lng: 100.6210 },
      { id: 'YL07', name: 'Lat Phrao 101', nameTh: 'ลาดพร้าว 101', lat: 13.7797, lng: 100.6288 },
      { id: 'YL08', name: 'Bang Kapi', nameTh: 'บางกะปิ', lat: 13.7699, lng: 100.6385 },
      { id: 'YL09', name: 'Lam Sali', nameTh: 'แยกลำสาลี', lat: 13.7634, lng: 100.6439 },
      { id: 'YL10', name: 'Si Kritha', nameTh: 'ศรีกรีฑา', lat: 13.7508, lng: 100.6508 },
      { id: 'YL11', name: 'Hua Mak', nameTh: 'หัวหมาก', lat: 13.7431, lng: 100.6477 },
      { id: 'YL12', name: 'Kalantan', nameTh: 'กลันตัน', lat: 13.7319, lng: 100.6418 },
      { id: 'YL13', name: 'Si Nut', nameTh: 'ศรีนุช', lat: 13.7197, lng: 100.6360 },
      { id: 'YL14', name: 'Srinagarindra 38', nameTh: 'ศรีนครินทร์ 38', lat: 13.7081, lng: 100.6318 },
      { id: 'YL15', name: 'Suan Luang Rama IX', nameTh: 'สวนหลวง ร.9', lat: 13.6961, lng: 100.6365 },
      { id: 'YL16', name: 'Si Udom', nameTh: 'ศรีอุดม', lat: 13.6825, lng: 100.6393 },
      { id: 'YL17', name: 'Si Iam', nameTh: 'ศรีเอี่ยม', lat: 13.6749, lng: 100.6415 },
      { id: 'YL18', name: 'Si La Salle', nameTh: 'ศรีลาซาล', lat: 13.6655, lng: 100.6425 },
      { id: 'YL19', name: 'Si Bearing', nameTh: 'ศรีแบริ่ง', lat: 13.6575, lng: 100.6382 },
      { id: 'YL20', name: 'Si Dan', nameTh: 'ศรีด่าน', lat: 13.6500, lng: 100.6322 },
      { id: 'YL21', name: 'Si Thepha', nameTh: 'ศรีเทพา', lat: 13.6409, lng: 100.6247 },
      { id: 'YL22', name: 'Thipphawan', nameTh: 'ทิพวัล', lat: 13.6293, lng: 100.6133 },
      { id: 'YL23', name: 'Samrong', nameTh: 'สำโรง', lat: 13.6508, lng: 100.6033 },
    ],
    pink: [
      // Note: New Line
      { id: 'PK01', name: 'Nonthaburi Civic Centre', nameTh: 'ศูนย์ราชการนนทบุรี', lat: 13.8601, lng: 100.5165 },
      { id: 'PK02', name: 'Khae Rai', nameTh: 'แคราย', lat: 13.8601, lng: 100.5241 },
      { id: 'PK03', name: 'Sanambin Nam', nameTh: 'สนามบินน้ำ', lat: 13.8601, lng: 100.5100 },
      { id: 'PK04', name: 'Samakkhi', nameTh: 'สามัคคี', lat: 13.8711, lng: 100.5283 },
      { id: 'PK05', name: 'Royal Irrigation Department', nameTh: 'กรมชลประทาน', lat: 13.8805, lng: 100.5361 },
      { id: 'PK06', 'name': 'Pak Kret Bypass', nameTh: 'เลี่ยงเมืองปากเกร็ด', lat: 13.8942, lng: 100.5478 },
      { id: 'PK07', name: 'Pak Kret 28', nameTh: 'ปากเกร็ด 28', lat: 13.9038, lng: 100.5566 },
      { id: 'PK08', name: 'Muang Thong Thani', nameTh: 'เมืองทองธานี', lat: 13.9119, lng: 100.5647 },
      { id: 'PK09', name: 'Si Rat', nameTh: 'ศรีรัช', lat: 13.9142, lng: 100.5750 },
      { id: 'PK10', name: 'Chaeng Watthana 14', nameTh: 'แจ้งวัฒนะ 14', lat: 13.9079, lng: 100.5878 },
      { id: 'PK11', name: 'Government Complex', nameTh: 'ศูนย์ราชการเฉลิมพระเกียรติ', lat: 13.8997, lng: 100.5843 },
      { id: 'PK12', name: 'TOT', nameTh: 'ทีโอที', lat: 13.8931, lng: 100.5815 },
      { id: 'PK13', name: 'Lak Si', nameTh: 'หลักสี่', lat: 13.8864, lng: 100.5849 },
      { id: 'PK14', name: 'Rajabhat Phranakhon', nameTh: 'ราชภัฏพระนคร', lat: 13.8888, lng: 100.5956 },
      { id: 'PK15', name: 'Wat Phra Sri Mahathat', nameTh: 'วัดพระศรีมหาธาตุ', lat: 13.9015, lng: 100.6015 },
      { id: 'PK16', name: 'Ram Inthra 3', nameTh: 'รามอินทรา 3', lat: 13.9048, lng: 100.6094 },
      { id: 'PK17', name: 'Lat Pla Khao', nameTh: 'ลาดปลาเค้า', lat: 13.8967, lng: 100.6178 },
      { id: 'PK18', name: 'Ram Inthra Km. 4', nameTh: 'รามอินทรา กม.4', lat: 13.8878, lng: 100.6268 },
      { id: 'PK19', name: 'Maiyalap', nameTh: 'มัยลาภ', lat: 13.8795, lng: 100.6345 },
      { id: 'PK20', name: 'Vatcharaphon', nameTh: 'วัชรพล', lat: 13.8725, lng: 100.6433 },
      { id: 'PK21', name: 'Ram Inthra Km. 6', nameTh: 'รามอินทรา กม.6', lat: 13.8653, lng: 100.6540 },
      { id: 'PK22', name: 'Khubon', nameTh: 'คู้บอน', lat: 13.8596, lng: 100.6653 },
      { id: 'PK23', name: 'Ram Inthra Km. 9', nameTh: 'รามอินทรา กม.9', lat: 13.8540, lng: 100.6749 },
      { id: 'PK24', name: 'Outer Ring Road - Ram Inthra', nameTh: 'วงแหวนรามอินทรา', lat: 13.8475, lng: 100.6841 },
      { id: 'PK25', name: 'Nopparat', nameTh: 'นพรัตน์', lat: 13.8398, lng: 100.6934 },
      { id: 'PK26', name: 'Bang Chan', nameTh: 'บางชัน', lat: 13.8306, lng: 100.7020 },
      { id: 'PK27', name: 'Setthabutbamphen', nameTh: 'เศรษฐบุตรบำเพ็ญ', lat: 13.8211, lng: 100.7100 },
      { id: 'PK28', name: 'Min Buri Market', nameTh: 'ตลาดมีนบุรี', lat: 13.8139, lng: 100.7170 },
      { id: 'PK29', name: 'Chaeng Watthana - Pak Kret 28', nameTh: 'แจ้งวัฒนะ-ปากเกร็ด 28', lat: 13.9038, lng: 100.5566 }, // Duplicate with PK07 - Clarification needed from official sources
      { id: 'PK30', name: 'Min Buri', nameTh: 'มีนบุรี', lat: 13.8105, lng: 100.7245 },
    ],
  },
  arl: [
    { id: 'A1', name: 'Suvarnabhumi', nameTh: 'สุวรรณภูมิ', lat: 13.6898, lng: 100.7501 },
    { id: 'A2', name: 'Lat Krabang', nameTh: 'ลาดกระบัง', lat: 13.7258, lng: 100.7480 },
    { id: 'A3', name: 'Ban Thap Chang', nameTh: 'บ้านทับช้าง', lat: 13.7319, lng: 100.6860 },
    { id: 'A4', name: 'Hua Mak', nameTh: 'หัวหมาก', lat: 13.7431, lng: 100.6477 },
    { id: 'A5', name: 'Ramkhamhaeng', nameTh: 'รามคำแหง', lat: 13.7533, lng: 100.5986 },
    { id: 'A6', name: 'Makkasan', nameTh: 'มักกะสัน', lat: 13.7538, lng: 100.5644 },
    { id: 'A7', name: 'Ratchaprarop', nameTh: 'ราชปรารภ', lat: 13.7583, lng: 100.5414 },
    { id: 'A8', name: 'Phaya Thai', nameTh: 'พญาไท', lat: 13.7567, lng: 100.5339 },
  ],
  srt: {
    // Note: New Line System
    lightRed: [
      { id: 'RW01', name: 'Taling Chan', nameTh: 'ตลิ่งชัน', lat: 13.7801, lng: 100.4492 },
      { id: 'RW02', name: 'Bang Bamru', nameTh: 'บางบำหรุ', lat: 13.7852, lng: 100.4842 },
      { id: 'RW04', name: 'Bang Son', nameTh: 'บางซ่อน', lat: 13.8159, lng: 100.5298 },
      { id: 'RW05', name: 'Krung Thep Aphiwat', nameTh: 'กรุงเทพอภิวัฒน์', lat: 13.8058, lng: 100.5350 }, // Central Station
      { id: 'RW06', name: 'Bang Sue Grand Station', nameTh: 'สถานีกลางบางซื่อ', lat: 13.8040, lng: 100.5398 }, // Interchange with MRT Blue
    ],
    darkRed: [
      { id: 'RN01', name: 'Rangsit', nameTh: 'รังสิต', lat: 14.0150, lng: 100.6186 },
      { id: 'RN02', name: 'Lak Hok', nameTh: 'หลักหก', lat: 13.9789, lng: 100.6094 },
      { id: 'RN03', name: 'Don Mueang', nameTh: 'ดอนเมือง', lat: 13.9298, lng: 100.6017 },
      { id: 'RN04', name: 'Kan Kheha', nameTh: 'การเคหะ', lat: 13.9008, lng: 100.5902 },
      { id: 'RN05', name: 'Lak Si', nameTh: 'หลักสี่', lat: 13.8864, lng: 100.5849 },
      { id: 'RN06', name: 'Thung Song Hong', nameTh: 'ทุ่งสองห้อง', lat: 13.8744, lng: 100.5756 },
      { id: 'RN07', name: 'Bang Khen', nameTh: 'บางเขน', lat: 13.8592, lng: 100.5651 },
      { id: 'RN08', name: 'Wat Samian Nari', nameTh: 'วัดเสมียนนารี', lat: 13.8415, lng: 100.5562 },
      { id: 'RN09', name: 'Chatuchak', nameTh: 'จตุจักร', lat: 13.8242, lng: 100.5487 },
      { id: 'RN10', name: 'Krung Thep Aphiwat', nameTh: 'กรุงเทพอภิวัฒน์', lat: 13.8058, lng: 100.5350 }, // Central Station
    ],
  },
};

const OPERATING_HOURS = {
  weekday: { open: '06:00', close: '24:00' },
  weekend: { open: '06:00', close: '24:00' },
  holiday: { open: '06:00', close: '24:00' },
};

const DEFAULT_ACCESSIBILITY = {
  wheelchairAccessible: true,
  elevatorAvailable: true,
  tactilePaving: true,
  audioAnnouncements: true,
};

async function seedTransitData(): Promise<void> {
  const dbService = DatabaseService.getInstance();
  
  try {
    console.log('🌱 Seeding Bangkok transit station data...');
    
    await dbService.initialize();
    
    let stationCount = 0;
    
    // Seed BTS Sukhumvit Line stations
    console.log('🚇 Adding BTS Sukhumvit Line stations...');
    for (const station of BANGKOK_STATIONS.bts.sukhumvit) {
      await insertStation(dbService, {
        ...station,
        type: 'BTS',
        line: 'Sukhumvit',
      });
      stationCount++;
    }
    
    // Seed BTS Silom Line stations
    console.log('🚇 Adding BTS Silom Line stations...');
    for (const station of BANGKOK_STATIONS.bts.silom) {
      await insertStation(dbService, {
        ...station,
        type: 'BTS',
        line: 'Silom',
      });
      stationCount++;
    }
    
    // Seed MRT Blue Line stations
    console.log('🚇 Adding MRT Blue Line stations...');
    for (const station of BANGKOK_STATIONS.mrt.blue) {
      await insertStation(dbService, {
        ...station,
        type: 'MRT',
        line: 'Blue',
      });
      stationCount++;
    }
    
    // Seed MRT Purple Line stations
    console.log('🚇 Adding MRT Purple Line stations...');
    for (const station of BANGKOK_STATIONS.mrt.purple) {
      await insertStation(dbService, {
        ...station,
        type: 'MRT',
        line: 'Purple',
      });
      stationCount++;
    }
    
    // Seed Airport Rail Link stations
    console.log('🚇 Adding Airport Rail Link stations...');
    for (const station of BANGKOK_STATIONS.arl) {
      await insertStation(dbService, {
        ...station,
        type: 'ARL',
        line: 'Airport Rail Link',
      });
      stationCount++;
    }
    
    // Add station connections (simplified)
    console.log('🔗 Adding station connections...');
    await addStationConnections(dbService);
    
    console.log(`✅ Successfully seeded ${stationCount} Bangkok transit stations`);
    console.log('📊 Station breakdown:');
    console.log(`   - BTS Sukhumvit: ${BANGKOK_STATIONS.bts.sukhumvit.length} stations`);
    console.log(`   - BTS Silom: ${BANGKOK_STATIONS.bts.silom.length} stations`);
    console.log(`   - MRT Blue: ${BANGKOK_STATIONS.mrt.blue.length} stations`);
    console.log(`   - MRT Purple: ${BANGKOK_STATIONS.mrt.purple.length} stations`);
    console.log(`   - Airport Rail Link: ${BANGKOK_STATIONS.arl.length} stations`);
    
  } catch (error) {
    console.error('❌ Failed to seed transit data:', error);
    throw error;
  } finally {
    await dbService.close();
  }
}

async function insertStation(
  dbService: DatabaseService,
  stationData: {
    id: string;
    name: string;
    nameTh: string;
    lat: number;
    lng: number;
    type: 'BTS' | 'MRT' | 'ARL';
    line: string;
  }
): Promise<void> {
  const sql = `
    INSERT OR REPLACE INTO transit_stations (
      id, name, name_en, name_th, type, line, lat, lng,
      exits, connections, accessibility, operating_hours,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `;
  
  await dbService.run(sql, [
    stationData.id,
    stationData.name,
    stationData.name,
    stationData.nameTh,
    stationData.type,
    stationData.line,
    stationData.lat,
    stationData.lng,
    JSON.stringify([]), // exits - would be populated with real data
    JSON.stringify([]), // connections - would be populated with real data
    JSON.stringify(DEFAULT_ACCESSIBILITY),
    JSON.stringify(OPERATING_HOURS),
  ]);
}

async function addStationConnections(dbService: DatabaseService): Promise<void> {
  // Add major interchange connections
  const connections = [
    // Siam - BTS Sukhumvit to Silom line interchange (same station CEN)
    { station1: 'CEN', station2: 'CEN', walkingTime: 3, distance: 50, type: 'same_platform' },

    // Asok/Sukhumvit - BTS to MRT interchange
    { station1: 'E4', station2: 'BL22', walkingTime: 8, distance: 200, type: 'transfer_hall' },

    // Sala Daeng/Si Lom - BTS to MRT interchange
    { station1: 'S4', station2: 'BL23', walkingTime: 6, distance: 150, type: 'transfer_hall' },

    // Phaya Thai - BTS to ARL interchange
    { station1: 'N2', station2: 'A8', walkingTime: 10, distance: 300, type: 'transfer_hall' },

    // Mo Chit - BTS to MRT connection (Chatuchak Park)
    { station1: 'N8', station2: 'BL13', walkingTime: 15, distance: 400, type: 'street_level' },
  ];
  
  for (const connection of connections) {
    // Update both stations with connection info
    await updateStationConnections(dbService, connection.station1, [{
      connectedStationId: connection.station2,
      walkingTimeMinutes: connection.walkingTime,
      walkingDistanceMeters: connection.distance,
      connectionType: connection.type as any,
    }]);
    
    await updateStationConnections(dbService, connection.station2, [{
      connectedStationId: connection.station1,
      walkingTimeMinutes: connection.walkingTime,
      walkingDistanceMeters: connection.distance,
      connectionType: connection.type as any,
    }]);
  }
}

async function updateStationConnections(
  dbService: DatabaseService,
  stationId: string,
  connections: Array<{
    connectedStationId: string;
    walkingTimeMinutes: number;
    walkingDistanceMeters: number;
    connectionType: string;
  }>
): Promise<void> {
  const sql = `
    UPDATE transit_stations 
    SET connections = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `;
  
  await dbService.run(sql, [JSON.stringify(connections), stationId]);
}

// Seed fare data
async function seedFareData(dbService: DatabaseService): Promise<void> {
  console.log('💰 Seeding fare data...');
  
  // This would be populated with actual fare rules between stations
  // For now, we'll use the calculation logic in the route optimization service
  
  console.log('✅ Fare data seeding completed');
}

// Run seeding if script is called directly
if (require.main === module) {
  seedTransitData()
    .then(() => {
      console.log('🎉 Transit data seeding completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Transit data seeding failed:', error);
      process.exit(1);
    });
}

export { seedTransitData };