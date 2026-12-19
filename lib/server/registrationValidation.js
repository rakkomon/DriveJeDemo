import {requireValue} from './errors.js';
import {DEFAULT_REGISTRATION_FIELDS} from '../app/registrationSchema.js';
export function validateRegistrationSchema(input){
  requireValue(input&&typeof input.version==='string'&&/^[\w-]{1,64}$/.test(input.version),'invalidRequest');
  requireValue(typeof input.noticeVersion==='string'&&input.noticeVersion.length>0&&input.noticeVersion.length<=100,'invalidRequest');
  requireValue(Array.isArray(input.fields)&&input.fields.length>0&&input.fields.length<=DEFAULT_REGISTRATION_FIELDS.length,'invalidRequest');
  requireValue(new Set(input.fields.map(f=>f.id)).size===input.fields.length,'invalidRequest');
  const fields=input.fields.map(f=>{
    const allowed=DEFAULT_REGISTRATION_FIELDS.find(a=>a.id===f.id);
    requireValue(allowed&&typeof f.required==='boolean'&&typeof f.exportColumn==='string'&&/^[A-Za-z][A-Za-z0-9 _-]{0,63}$/.test(f.exportColumn),'invalidRequest');
    return {...allowed,required:f.required,exportColumn:f.exportColumn};
  });
  for(const id of ['fullName','documentType','documentNumber','dateOfBirth','phone'])requireValue(fields.some(f=>f.id===id&&f.required),'invalidRequest');
  return {version:input.version,noticeVersion:input.noticeVersion,fields,retentionPolicyVersion:null,retentionDecisionPending:true};
}
export function registrationCheck(schema,values,licenceClass,now=new Date()){
  requireValue(values&&typeof values==='object'&&!Array.isArray(values),'invalidRequest');
  requireValue(Object.keys(values).every(k=>schema.fields.some(f=>f.id===k)),'invalidRequest');
  const normalized={},errors={};
  for(const field of schema.fields){const value=values[field.id]??'';requireValue(typeof value==='string'&&value.length<=500,'invalidRequest');normalized[field.id]=value.trim();if(field.required&&!value.trim())errors[field.id]='required';}
  const v=normalized;
  if(v.documentType&&!['ic','passport'].includes(v.documentType))errors.documentType='invalid';
  if(v.documentNumber){
    if(v.documentType==='ic'){
      const id=v.documentNumber.replace(/[- ]/g,'');normalized.documentNumber=id;
      if(!/^\d{12}$/.test(id)||/^0+$/.test(id))errors.documentNumber='invalid';
      else if(v.dateOfBirth&&v.dateOfBirth.replaceAll('-','').slice(2)!==id.slice(0,6))errors.dateOfBirth='identityMismatch';
    }else if(v.documentType==='passport'&&!/^[A-Za-z0-9]{5,20}$/.test(v.documentNumber))errors.documentNumber='invalid';
  }
  if(v.dateOfBirth){
    const date=new Date(v.dateOfBirth),today=new Date(+now+8*3600000).toISOString().slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v.dateOfBirth)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==v.dateOfBirth||v.dateOfBirth>today)errors.dateOfBirth='invalid';
    else{const age=Number(today.slice(0,4))-date.getUTCFullYear()-(today.slice(5)<v.dateOfBirth.slice(5)?1:0);if(age<(['D','DA'].includes(licenceClass)?17:16)||age>110)errors.dateOfBirth='ageIneligible';}
  }
  if(v.phone&&!/^\+[1-9]\d{7,14}$/.test(v.phone.replace(/[ -]/g,'')))errors.phone='invalid';
  if(v.postcode&&!/^\d{5}$/.test(v.postcode))errors.postcode='invalid';
  if(v.language&&!['ms','en'].includes(v.language))errors.language='invalid';
  if(v.licencesHeld&&v.licencesHeld.split(',').some(c=>!['D','DA','B2','BFULL'].includes(c.trim())))errors.licencesHeld='invalid';
  return {values:normalized,errors,missingFieldIds:Object.keys(errors),complete:Object.keys(errors).length===0};
}
