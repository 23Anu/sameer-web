const sample={schools:[],staff:[],fleet:[]}
for(const [id,name,bus,route,driver,supervisor] of [
 ['01','Oakfield','DEMO-21','08','Dev Demo','Mira Demo'],
 ['02','Riverbend','DEMO-32','12','Ravi Demo','Isha Demo']
]){
 sample.schools.push([id,name+' School','Demo district '+id,'Route '+route,bus,150])
 for(const [code,role,person] of [['DRV','Driver',driver],['SUP','Supervisor',supervisor]])
  sample.staff.push([code+'-'+id,person,role,'Demo only',bus,id])
 for(const [category,amount,status,day] of [['Fuel',1035,'Paid',14],['Service',3200,'Paid',15],['EMI',8500,id==='01'?'Overdue':'Upcoming',22],['Maintenance',900,'Scheduled',24]]){
 const date='2026-12-'+day,paid=status==='Paid'
 sample.fleet.push([category+id,bus,category,date,date,paid?date:null,status,amount,category==='Fuel'?10:null,12000,'Sample '+category,'TEST-'+id,paid?'Ready':'Not ready'])
 }
}
