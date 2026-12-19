// Shared field metadata. Validation and authorization run again on the server.
export const REGISTRATION_FIELDS = [
  ['fullName','Full name','Nama penuh','text',0],
  ['documentType','Document type (ic/passport)','Jenis dokumen (ic/passport)','text',0],
  ['documentNumber','IC / passport number','Nombor KP / pasport','text',0],
  ['dateOfBirth','Date of birth','Tarikh lahir','date',0],
  ['phone','Phone (+60…)','Telefon (+60…)','tel',1],
  ['address','Residential address','Alamat kediaman','text',1],
  ['postcode','Postcode','Poskod','text',1],
  ['state','State','Negeri','text',1],
  ['licencesHeld','Existing licences (comma-separated)','Lesen sedia ada (pisahkan dengan koma)','text',2],
  ['licenceNumber','Existing licence number','Nombor lesen sedia ada','text',2],
  ['language','Preferred language (ms/en)','Bahasa pilihan (ms/en)','text',2],
];
export const DEFAULT_REGISTRATION_FIELDS=REGISTRATION_FIELDS.map(([id,en,bm,type,step])=>({id,label:{en,bm},type,step,required:!['licenceNumber','licencesHeld'].includes(id),exportColumn:id}));
