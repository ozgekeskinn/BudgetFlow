// Kullanıcının coğrafi konum bilgileri
export interface UserGeo {
  lat: string;
  lng: string;
}

// Kullanıcının adres bilgileri
export interface UserAddress {
  street: string;
  suite: string;
  city: string;
  zipcode: string;
  geo: UserGeo;
}

// Kullanıcının şirket bilgileri
export interface UserCompany {
  name: string;
  catchPhrase: string;
  bs: string;
}

// API kullanıcı modeli
export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  address: UserAddress;
  phone: string;
  website: string;
  company: UserCompany;
}
