import sys,os,json,random,datetime,unittest
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); sys.path.insert(0,R+'/src')
import genome,targets,genome_score as gs
G=genome.load(R+'/src/genome.json'); 
LAST=[h['groups'] for h in G['history'] if h.get('groups')]
if not any(G['groups'].values()): G=dict(G,groups=LAST[-1])   # between rounds, judge with the last round's groups
U='https://musicalsummaries.com/songs/%s/'
def rows(rates,imp,seed=1):
    rnd=random.Random(seed); out=[]
    for a,ss in G['groups'].items():
        for s in ss: out.append(dict(page=U%s,impressions=imp,clicks=sum(rnd.random()<rates[a] for _ in range(imp)),position=8))
    return out
run=dict(G,started='2027-01-01'); day=lambda n:datetime.date(2027,1,1)+datetime.timedelta(n)
class T(unittest.TestCase):
    def test_each_song_once(self):
        a=[s for v in G['groups'].values() for s in v]; self.assertEqual(len(a),len(set(a)))
    def test_not_started(self): self.assertEqual(gs.judge([],G,day(40))['verdict'],'NOT_STARTED' if not G['started'] else 'WAIT')
    def test_waits_for_time(self): self.assertEqual(gs.judge(rows(dict(control=.02,meaning=.2,story=.02),200),run,day(10))['verdict'],'WAIT')
    def test_waits_when_thin(self): self.assertEqual(gs.judge(rows(dict(control=.0,meaning=.2,story=.0),5),run,day(30))['verdict'],'WAIT')
    def test_thin_ends(self): self.assertEqual(gs.judge(rows(dict(control=.0,meaning=.2,story=.0),5),run,day(90))['verdict'],'NO_WINNER')
    def test_real_winner(self):
        v=gs.judge(rows(dict(control=.03,meaning=.08,story=.03),200),run,day(30)); self.assertEqual((v['verdict'],v['best']),('WINNER','meaning'))
    def test_no_false_winners(self):
        n=sum(gs.judge(rows(dict(control=.04,meaning=.04,story=.04),100,seed=i),run,day(30))['verdict']=='WINNER' for i in range(40)); self.assertLessEqual(n,6)
    def test_targets_wait_for_the_test(self):
        for a,ss in G['groups'].items():
            for s in ss: self.assertEqual(genome.angle(dict(slug=s,main={'sec':1},target={'phrase':'x'}),G),a)
        self.assertEqual(genome.angle(dict(slug='brand-new',main=None,target={'phrase':'x'}),G),'target')
        self.assertEqual(genome.angle(dict(slug='brand-new',main=None,target=None),G),G['default'])
    def test_target_titles_fit(self):
        for s,t in genome.load(R+'/src/targets.json').items(): self.assertLessEqual(len(targets.title(t,genome.MAX_TITLE)),genome.MAX_TITLE,s)
    def test_ignores_other_pages(self): self.assertIsNone(gs.slug('https://musicalsummaries.com/shelves/classics/'))
unittest.main()
