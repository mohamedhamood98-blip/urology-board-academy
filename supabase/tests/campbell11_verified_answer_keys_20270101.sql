-- Regression test for 68 source-confirmed miskeyed published Campbell 11 MCQs.
-- Source: Chapter-specific question/answer labels in the user's 624-page PDF.
-- Expected keys and choice hashes only; no book text, user records or credentials.
with expected(qid,correct_id,chapter_number,original_number,choice_hash) as (values
('2cba2465-ee19-4979-8c88-0725db57e750'::uuid,'b3c43ee4-b4cb-4d65-83b0-b318e3e09261'::uuid,37,26,'56d8758b5da256dd8a987742c7b2e0df'),
('33f14bc4-d8f7-441c-b53c-a20a3bd05dbc'::uuid,'ddcb102d-d033-4be8-836d-c79b4070042b'::uuid,37,27,'8d045e78456406fc4fe17306da502b95'),
('3d33ac7f-c206-4e9c-954d-d68dddebf904'::uuid,'224c0329-78f2-4d64-b2a7-53eea6afd792'::uuid,52,25,'362d0f2e2f9880e62d33c4d51fbc7c1d'),
('83c7355f-3cfb-400b-8866-437b7e43ecd0'::uuid,'0d6fdcd7-e553-4eb8-bd31-4b8f4f027d59'::uuid,52,26,'04aba61ddbb7942b12ed21d79c6b26c1'),
('e20ea1a3-802a-4890-a286-79f4dabdca55'::uuid,'8065fb09-bc4d-40cb-bb2e-86c422ef4e10'::uuid,52,30,'b2f25f23f2cbfd6ce4d1d9c27859c2c3'),
('babc08de-6488-45be-985e-636a0109dc0a'::uuid,'221c3dfa-35be-43a6-90e0-55fef9392746'::uuid,52,33,'8fa7427da9795538e5e7a05b7ef3e498'),
('07701925-3d3e-4b02-b693-44f6507e8172'::uuid,'f0fe8876-2daa-4679-ae15-d79674cb7fe1'::uuid,54,23,'a4df365ea2015ac2879553f8fe0e71b2'),
('13539af4-423b-482b-9f8b-a508146939f3'::uuid,'2aa6f99d-7f9e-420c-8355-87e7e108b031'::uuid,54,24,'3ad7377d2e9e5d70324ee2edb04ba373'),
('ebc2b6e0-a639-44d4-835d-5750d631f121'::uuid,'1fd6c6df-8c5f-4d95-bb20-7ee3cce71278'::uuid,54,25,'a280a8503074169de8af78c6c07564cd'),
('de69ff6e-6e86-47d3-b44d-36ddb0a1d20b'::uuid,'dfd62a87-8d17-4d28-be42-130e9fb60b70'::uuid,54,26,'052427b71aa23d5c1c5ebc0c41d44341'),
('ac77d391-76ff-4f4f-8359-46ef708be573'::uuid,'8a0cce37-9553-4e42-83fa-a6b462fa3f33'::uuid,54,27,'5bd50bddc31ac7fe86acd9e5de2a7a9b'),
('a8311930-68b7-476b-a7bf-b350ee74c382'::uuid,'65f082c0-6eb8-48a2-8828-2898488c1dc7'::uuid,54,28,'6983a06912af4f0574eaa930646a438e'),
('98fb7e2c-65b8-46a4-8e17-6b28efec5bbf'::uuid,'83a6f0b0-d04b-4575-a78c-f5e3aa967c8c'::uuid,54,29,'5e6e1395e8be4111a345e647676a30cf'),
('11707bff-f442-44fb-b16b-21bec7d19ef5'::uuid,'cadeac5d-77b7-4e24-a2b1-89b7fcfc2c90'::uuid,54,30,'c5e0e969766f0c7cd15e9357124b8584'),
('1c2821e8-f10b-4124-a759-d2a20211ab01'::uuid,'1032f166-cbe8-4642-875d-1b401ea90e6b'::uuid,54,32,'94f34d1db1472ec1d18c2f69f7039af7'),
('749d76ac-e01c-4e52-b9b3-4b27980e7e92'::uuid,'ca37c7ba-21fb-4e3c-9d74-3447fb07f5e5'::uuid,54,33,'8beb2b6c6b09744fbbf02c29f35f804a'),
('8ba32905-4fb8-46b1-9758-e54a727fd662'::uuid,'6ac9eb3d-e946-47f9-80c9-809342012532'::uuid,54,36,'aa817d5d7358b6a42c7c0fc8bac0163e'),
('dac3a766-0702-458b-80fd-f7fb4f42d049'::uuid,'9b5673ab-99e4-403b-915e-aeefa818d916'::uuid,54,37,'2881fda6367de583f7c570aa48c82a51'),
('7d97f166-2c08-4cde-aeac-dd4d56229176'::uuid,'86122022-2f31-4e41-9fdb-dd8b8f4edf32'::uuid,65,25,'ab074e084832570f0c60d3cd552c5904'),
('5cfa073b-f079-438a-9008-dca5ea48c792'::uuid,'609de2a3-7b04-430f-9c1c-dba939495a30'::uuid,65,26,'417ba288c0a2921b9d7c6fd3d91a6ba0'),
('4e5ecbc6-1290-4d7a-8f5d-e134df9c3fa8'::uuid,'f55db753-b524-4ab4-91d9-5d6c01fadf42'::uuid,65,28,'02dcab3d5df53e7328c10dde7fe9d935'),
('53c496da-4b3f-43fe-a89a-9605d10722f8'::uuid,'79720625-f097-4e44-b59a-451fd64b2ba5'::uuid,65,29,'e4ecfdc0b2d24ce181c997ce3efb9d19'),
('6f17d82f-5e35-4875-9071-52cfc9d44dc0'::uuid,'7af4a111-1907-4b6c-a945-c1ff8c1de09f'::uuid,65,30,'3e73b2bb48c7513870b3f71ddea70d6f'),
('b3060678-8396-429d-be7e-f8bec24fbfa5'::uuid,'adc7baf6-806f-4022-b382-f5a990c875d6'::uuid,65,36,'ede12d9182042008b7e21fe54bf28a72'),
('01eab539-d03d-4684-9829-7e4e0d9307a8'::uuid,'b5806490-f148-4519-8376-2f466aef1767'::uuid,73,12,'1babb0fd9b0ce907bbd2b0fc0efd99c6'),
('843ffd29-6f77-4b8d-9140-d43badba02df'::uuid,'161d9c00-af74-4454-83ce-27eb2a788fb3'::uuid,75,26,'68d445ec5e8c51751cb72f672024e0d7'),
('e29b3b1d-53f6-40db-b062-05804bc702f6'::uuid,'5b305a54-256e-4f7f-ad7c-425a0f9ad166'::uuid,75,27,'2e0a2c3deb263b4374d3498524eecfbb'),
('a8388648-ca52-40ff-a850-1d6096853c32'::uuid,'dbea4fe8-f41f-4e28-b996-232760134674'::uuid,75,29,'60e49efa2c973e968ebd90072d8eedb6'),
('36980f7c-596b-4b48-bb6c-27ac02a0fc5f'::uuid,'66be3029-2d9f-4112-afdd-b5f9051a1b9c'::uuid,75,30,'b6a54342e061640008d56c61c587af1d'),
('1fd16aa4-faa4-4981-85a8-3a50541d38c4'::uuid,'e305fe15-4643-4d65-a107-f6247ed4ca2c'::uuid,75,31,'03fb96ca9c3fc8d414a3bae1d5e0a736'),
('fbe485ec-5ed9-4e63-aee9-a04cf0e8d6ec'::uuid,'af46d0a9-49d9-41af-9c21-63cb68278425'::uuid,75,32,'45ecdc4b57a6c9dd2fb1133a55dd0de7'),
('4b08df98-0058-48ad-ae9d-f86950c65642'::uuid,'a81afbfe-0981-4eab-89f7-004538a8147b'::uuid,75,33,'50684a5fc12b349698b134342a0212f1'),
('caee7305-bdf2-4941-89e2-fd940b148a8f'::uuid,'a169506c-9f01-4df6-a0fa-6fe25b85f4a2'::uuid,75,34,'1f7b87d50e272ea1e8e77ea0a22509c7'),
('3ded26f3-8d97-420f-bbd3-25f25a9c01ff'::uuid,'719f1104-2a02-4f2d-ab80-0b20caee6a2e'::uuid,75,35,'0f3dab502e488f0689b9a79445841c87'),
('23b3bac6-c677-4790-95c3-342005b51117'::uuid,'b5777d68-2615-4ef1-aeea-149c832c5d88'::uuid,75,36,'131e9f77f4df202a7c8f78381594e870'),
('f3a302e4-ca03-4238-885a-395c35b5b874'::uuid,'0767b96e-5f45-4b92-b92a-1216da4d2d2f'::uuid,75,37,'823b1202bb97a9e58313b6fb417519e0'),
('c6e1f343-cf21-43c8-80dd-3bb172b920bc'::uuid,'918f93d8-cb10-423f-8d2f-922a85627bd5'::uuid,75,38,'33a02c30148b6b1e957194defdce8db3'),
('a613e890-5060-46af-9d19-cef85265424d'::uuid,'81b87a26-5a60-4d76-87d7-f97230b2d3b9'::uuid,75,39,'de6f2149618f1270bc15b35fcc6ab06c'),
('975fe7ae-a618-4f8f-bf76-1a6bb5a9919e'::uuid,'6e023bcd-d5f9-4d4e-a9ea-a87eb1807b56'::uuid,75,40,'77fa2afc8b3b30e506d14eea781ed337'),
('13faee58-5761-415c-8114-d3bb31c3680d'::uuid,'a997babd-9a0a-45b1-b94e-b94a1978e155'::uuid,75,44,'571528f11f4cffdc379a0282c112d448'),
('9c31e73b-9a65-43dd-97f8-982baae68d80'::uuid,'2e4a0145-0670-41bd-8db8-e065834367b1'::uuid,84,22,'2c1794200979ee736a39def7c0d2e826'),
('c0aeb153-792b-4e8e-826f-e1ce346caef9'::uuid,'3147ec70-dd25-4ea5-9fe4-b466bb167d65'::uuid,84,26,'f143f7e2c2fe8092d9f677b04283a8a7'),
('fc490f5b-1dd9-4741-b341-c10202be134d'::uuid,'a604644d-0508-4d30-8c1d-36b570f63670'::uuid,84,28,'d7b6970ed4376e8fa9f54e1f2c76691b'),
('eaf23a95-57de-4a56-b6f1-32efcb9c13c2'::uuid,'ce2effeb-9d48-45f1-8c13-956bf289a775'::uuid,84,29,'4519fa43baa9740f0d6a135d7c7d733e'),
('43c3efdc-6e30-4e37-96fe-aa42f714bb86'::uuid,'d9552dad-be87-4a9d-92d4-4e7357269034'::uuid,84,32,'174dc0507cfaef27716e7c1ff00dc2d5'),
('c0bdceb3-993a-4d18-8e20-1ab7773e37da'::uuid,'69172f2a-c2ea-4c01-a9d3-20e4f8ef7c27'::uuid,84,33,'1898a1b1a1c680cddc916ceb8ebfc111'),
('e29b70cd-6217-4105-b967-638f3d851a9c'::uuid,'26ade14c-3686-4c0a-b744-5f5d9ea6c04a'::uuid,84,34,'eeaff81809896254c0cfac88276e37b1'),
('584881f6-8c63-4783-8bc2-f5efd2c6ad75'::uuid,'431c72c1-a7a7-4577-9b3d-4f7d3f36675d'::uuid,84,35,'d4d4fc9b67912ea0a67778b630775992'),
('f1f35f98-4f95-4bf0-bc73-22c2b650a1ef'::uuid,'9c164745-9591-4bb1-a224-3023aabb1276'::uuid,84,37,'67ea2a4e06f93c49568f41e5ef8815e3'),
('98b4c3fb-ce48-4fac-993f-673239a40280'::uuid,'0d0652a1-b430-4b23-8b82-742cbe922233'::uuid,95,4,'bd774193060707122db548482f0db6ce'),
('722755e9-fcdf-49df-9854-9af7448cd6d1'::uuid,'10692548-925c-45bc-bc2a-b9622114f4b6'::uuid,95,5,'0aaf95245775325bbaf9d72d1c4a6148'),
('e77565e7-bafc-49d9-8fb8-e385c0ae5dcd'::uuid,'d23f036a-30ed-4eb2-8db5-b57f40856fc9'::uuid,95,7,'f892809fe91a9ecbed2c8c23da1f4b5f'),
('7e806f84-4118-4da7-bc75-18fb1378d4b6'::uuid,'9e00157f-c4b3-49c6-add2-c06ed0bc1713'::uuid,98,29,'5d0c9ee92cf4d6bb6bf3c27f3585d20d'),
('0c34d749-4310-457e-a79f-df6f65e9cefc'::uuid,'411627ac-a81a-4752-88b9-b5f7061728b2'::uuid,98,31,'c38079bfd02a7307912bdfae72dfa6e1'),
('cb2d03a9-b1d0-46b3-a4a9-928c2e831646'::uuid,'f2a4424c-dc3e-4fb3-838e-72e10d84a02a'::uuid,98,33,'0fe5eeebb2d46cd902b53ce1505c8e12'),
('26f5ade6-5bf9-407c-a033-d36caa8c3e00'::uuid,'84c9c483-b519-40b3-91b8-d444c6fef52e'::uuid,98,34,'0142f1ae5d31b1b0f619be9d96b9f060'),
('00664d00-1548-45e5-b75e-5e9e99437e1f'::uuid,'357923b8-2b0c-4b26-81f7-c410f11bff7d'::uuid,98,35,'9eeec37c923e6c9e4e815c8f714630ce'),
('b2188911-803f-4a3b-a932-2e01754e6c96'::uuid,'50e2c3d8-1cff-4df6-bdf5-7d889cfc69bd'::uuid,98,37,'5a6e713dfe7dcf749217573ef97eb1db'),
('50c63ab6-dfbe-425b-964b-ee3ea1d78953'::uuid,'d82968bf-7722-43e6-ba81-91d57fe10f4a'::uuid,98,38,'1456c337ea5e17555105d82d5be6ee32'),
('3d8d64f7-cfe9-4b4a-b788-dd38c2f090ed'::uuid,'fd20713a-6574-483f-b3aa-1ac190a5cda1'::uuid,98,39,'70fa8a04864565c01ef0225109dfd9ed'),
('e4a6018e-6f63-40ed-9173-161284677d6e'::uuid,'7f8c73ab-033b-4c94-8573-39847d5b797b'::uuid,98,40,'f76ceb2fad1712b0cd68db915bf89115'),
('198803ad-e54b-41fa-be1e-c44449e02048'::uuid,'464ad64d-baab-484e-ab9c-90a25fe85e8b'::uuid,98,41,'e1ecf84069c7e9d9437cab0231adbffe'),
('3cc1662d-86a9-433f-a51c-ddc00709ddf4'::uuid,'e5e240be-b41d-48ad-a3e1-95b573d2d92a'::uuid,98,42,'dcde4d0960e6cc90ce533ed6d7e9451f'),
('35c288d8-bc45-461a-8dd7-d82515f7dc7e'::uuid,'91ea08fb-c9bf-4119-966c-8d1c43664556'::uuid,98,43,'98429b30b546d690d6faf7050e87f0a5'),
('e30953c9-40c7-438b-b699-5a1ed5d7d529'::uuid,'d3e604e3-5620-4162-a7f4-ccf8b7640903'::uuid,98,44,'f1780d6b936b21c9878a907c2400f40f'),
('427fdeef-801a-4151-8088-3a82221076db'::uuid,'23e31c1f-eca3-4ce2-8993-faf1067dcc3d'::uuid,98,46,'d6871063e20995b10e34c7b34ff72896'),
('d7be562a-41fd-4747-bcd8-b37ca4af7305'::uuid,'2d2d5314-792b-4004-83f8-82fb9ee0de93'::uuid,98,47,'c34146d28eb97c8ad122af846ac0b076'),
('e507172c-8de4-4d80-be89-c706e85361ac'::uuid,'2034ade7-b810-46a0-81b4-6c633c22e4d4'::uuid,131,2,'bdc6bd45e036fc318e01a86c1ecaf82c')
)
select e.chapter_number,e.original_number,
       coalesce(q.is_published and c.chapter_number=e.chapter_number
          and b.id='1f603124-b91c-4155-b57f-1d7bb8e63b3d'::uuid
          and k.correct_choice_id=e.correct_id
          and k.correct_choice_ids=array[e.correct_id]
          and a.question_id=e.qid
          and (select md5(string_agg(z.choice_label||':'||z.choice_text,'|' order by z.sort_order)) from public.answer_choices z where z.question_id=e.qid)=e.choice_hash,false) as passed
from expected e
left join public.questions q on q.id=e.qid
left join public.chapters c on c.id=q.chapter_id
left join public.books b on b.id=c.book_id
left join public.question_keys k on k.question_id=q.id
left join public.answer_choices a on a.id=k.correct_choice_id
order by e.chapter_number,e.original_number;
