import {operationalRecord} from '../operationalRecord';
import {validateSetup} from '../commands/setup';
test('only explicit test/archive flags are excluded',()=>{expect(operationalRecord({fullName:'Demo Example'})).toBe(true);for(const key of ['demo','test','teamTest','isTest','archived'])expect(operationalRecord({[key]:true})).toBe(false);});
test('campus fields are rejected by school-scoped configuration',()=>{expect(()=>validateSetup('vehicles',{campusId:'other',registration:'TEST',model:'Test',licenceClasses:['DA'],active:true})).toThrow();expect(validateSetup('vehicles',{registration:'TEST',model:'Test',licenceClasses:['DA'],active:true})).not.toHaveProperty('campusId');});
