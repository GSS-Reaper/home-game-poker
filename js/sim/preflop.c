#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
static uint64_t s0,s1; static inline uint64_t rn(){uint64_t a=s0,b=s1;s0=b;a^=a<<23;s1=a^b^(a>>17)^(b>>26);return s1+b;}
static inline int ri(int n){return ((rn()>>32)*(uint64_t)n)>>32;}
static int sh(int m){for(int h=12;h>=4;h--)if(((m>>(h-4))&31)==31)return h; if((m&0x100f)==0x100f)return 3; return -1;}
static int8_t SH[8192];
static inline int top(int m){return 31-__builtin_clz(m);}
static int ev(const int*c){int sm[4]={0},r1=0,r2=0,r3=0,r4=0;for(int i=0;i<7;i++){int b=1<<(c[i]>>2);sm[c[i]&3]|=b;r4|=r3&b;r3|=r2&b;r2|=r1&b;r1|=b;}
 int f=-1;for(int s=0;s<4;s++)if(__builtin_popcount(sm[s])>=5)f=s; if(f>=0&&SH[sm[f]]>=0)return 8<<20|SH[sm[f]];
 if(r4){int q=top(r4);return 7<<20|q<<4|top(r1&~(1<<q));}
 int t=r3,p=r2; if(t){int a=top(t);int rest=p&~(1<<a);if(rest)return 6<<20|a<<4|top(rest);}
 if(f>=0){int m=sm[f],v=5;for(int i=0;i<5;i++){int k=top(m);v=v<<4|k;m&=~(1<<k);}return v;}
 if(SH[r1]>=0)return 4<<20|SH[r1];
 if(t){int a=top(t),m=r1&~(1<<a);int k=top(m);m&=~(1<<k);return 3<<20|a<<8|k<<4|top(m);}
 if(p){int a=top(p);int q=p&~(1<<a);if(q){int b=top(q);return 2<<20|a<<8|b<<4|top(r1&~(1<<a)&~(1<<b));}
  int m=r1&~(1<<a),v=a;for(int i=0;i<3;i++){int k=top(m);v=v<<4|k;m&=~(1<<k);}return 1<<20|v;}
 int m=r1,v=0;for(int i=0;i<5;i++){int k=top(m);v=v<<4|k;m&=~(1<<k);}return v;}
int main(int ac,char**av){int part=atoi(av[1]);long N=atol(av[2]);s0=88172645463325252ULL+part*977;s1=362436069362436069ULL^part;for(int i=0;i<50;i++)rn();for(int m=0;m<8192;m++)SH[m]=sh(m);
 int idx=0;for(int a=0;a<13;a++)for(int b=0;b<=a;b++)for(int t=0;t<2;t++){if(a==b&&t)continue;if(idx++%2!=part)continue;
  int h0=a*4,h1=a==b?b*4+1:(t?b*4:b*4+1);int d[50],n=0;for(int c=0;c<52;c++)if(c!=h0&&c!=h1)d[n++]=c;
  double w2=0,w4=0;for(long k=0;k<N;k++){for(int i=0;i<11;i++){int j=i+ri(50-i);int x=d[i];d[i]=d[j];d[j]=x;}
   int c[7]={h0,h1,d[0],d[1],d[2],d[3],d[4]};int me=ev(c),best=-1,cnt=0;for(int o=0;o<3;o++){c[0]=d[5+2*o];c[1]=d[6+2*o];int v=ev(c);if(o==0)w2+=me>v?1:me==v?.5:0;if(v>best){best=v;cnt=1;}else if(v==best)cnt++;}
   w4+=me>best?1:me==best?1.0/(cnt+1):0;}
  printf("%d,%d,%s %.5f %.5f\n",a,b,a==b?"p":t?"s":"o",w2/N,w4/N);}
}
