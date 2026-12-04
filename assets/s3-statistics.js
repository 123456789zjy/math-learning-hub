(function(root){
  'use strict';
  const entries=[
    [1,'10.1-ungrouped-data',['不分組數據的集中趨勢','Centres of ungrouped data']],
    [2,'10.2-frequency-tables',['頻數分佈表的集中趨勢','Centres from frequency tables']],
    [3,'10.3-uses-and-abuses',['集中趨勢量數的應用與誤用','Uses and abuses of averages']],
    [4,'10.4-weighted-mean',['加權平均數','Weighted mean']],
    [5,'10.5-changes-in-data',['數據改變對集中趨勢的影響','How changing data affects the centre']]
  ];
  const sections=entries.map(([number,path,title])=>({
    ...root.S3Statistics?.[number],number,path,title
  }));
  root.FormLabs||={};root.FormLabs.s3||={};
  root.FormLabs.s3[10]={sections,chapterMock:root.S3StatisticsMock};
})(globalThis);
