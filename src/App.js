import React, { useState } from 'react';
import { Plus, Trash2, Copy, Eye, EyeOff } from 'lucide-react';

const DatabaseScriptGenerator = () => {
  const [schemaName, setSchemaName] = useState('');
  const [tableName, setTableName] = useState('');
  const [akColumns, setAkColumns] = useState([{ name: '', type: '' }]);
  const [attrColumns, setAttrColumns] = useState([{ name: '', type: '' }]);
  const [showPreview, setShowPreview] = useState(false);
  const [showFullScript, setShowFullScript] = useState(false);

  const convertCase = (str, toPascal = false) => {
    if (!str) return '';

    if (toPascal && /^[A-Z][a-zA-Z0-9]*$/.test(str)) return str;
    if (!toPascal && /^[a-z][a-zA-Z0-9]*$/.test(str)) return str;

    if (!toPascal && /^[A-Z]/.test(str)) {
      return str.charAt(0).toLowerCase() + str.slice(1);
    }

    if (toPascal && /^[a-z]/.test(str)) {
      return str.charAt(0).toUpperCase() + str.slice(1);
    }

    return str;
  };

  const addColumn = (type) => {
    if (type === 'ak') {
      setAkColumns([...akColumns, { name: '', type: '' }]);
    } else {
      setAttrColumns([...attrColumns, { name: '', type: '' }]);
    }
  };

  const removeColumn = (type, index) => {
    if (type === 'ak') {
      if (akColumns.length > 1) {
        setAkColumns(akColumns.filter((_, i) => i !== index));
      }
    } else {
      if (attrColumns.length > 1) {
        setAttrColumns(attrColumns.filter((_, i) => i !== index));
      }
    }
  };

  const updateColumn = (type, index, field, value) => {
    if (type === 'ak') {
      const newColumns = [...akColumns];
      newColumns[index][field] = value;
      setAkColumns(newColumns);
    } else {
      const newColumns = [...attrColumns];
      newColumns[index][field] = value;
      setAttrColumns(newColumns);
    }
  };

  const generateScript = () => {
    if (!schemaName || !tableName) return '';

    const validAkColumns = akColumns.filter(col => col.name && col.type);
    const validAttrColumns = attrColumns.filter(col => col.name && col.type);

    if (validAkColumns.length === 0 || validAttrColumns.length === 0) return '';

    const currentDate = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Use template literals carefully to avoid syntax errors
    const script = `
--============================================================================--
-- Tabela        : ${tableName}
-- Nome          : ${tableName}
-- Descrição     : Cadastro de ${tableName}
-- Última revisão: ${currentDate}
--============================================================================--



DROP TRIGGER  IF EXISTS ${tableName}TgBefore             ON ${schemaName}.${tableName};

DROP FUNCTION IF EXISTS ${schemaName}.${tableName}TgBefore  ( );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}List      ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')}, INTEGER );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}List      ( INTEGER, INTEGER );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Get       ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Get       ( control.dmPk );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Delete    ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Delete    ( control.dmPk );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}DependenciesExists ( control.dmPk );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Upsert    ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Update    ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Update    ( control.dmPk, ${validAttrColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Insert    ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Insert    ( control.dmPk, ${validAkColumns.map(col => 'control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Pk        ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Ak        ( control.dmPk );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Exists    ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')} );
DROP FUNCTION IF EXISTS ${schemaName}.${tableName}Exists    ( control.dmPk );

DROP TABLE    IF EXISTS ${schemaName}.${tableName};
DROP SEQUENCE IF EXISTS ${schemaName}.${tableName}Sq;

--============================================================================--
-- Objeto        : SEQUENCE
-- Nome          : ${schemaName}.${tableName}Sq
-- Descrição     : Relacionada à tabela ${tableName}.
--                 As sequências, neste modelo de dados são as geradoras de
--                 chaves primárias. A estratégia foi escolhida em oposição às
--                 outras opções por permitir maior detalhamento na costrução
--                 dos objetos.
CREATE SEQUENCE IF NOT EXISTS ${schemaName}.${tableName}Sq
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1
;
COMMENT
  ON SEQUENCE ${schemaName}.${tableName}Sq
  IS 'Relacionada à tabela ${tableName}. As sequências, neste modelo de dados, são as geradoras de chaves primárias. A estratégia foi escolhida em oposição às outras opções por permitir maior detalhamento na costrução dos objetos'
;

REVOKE  ALL
  ON    SEQUENCE ${schemaName}.${tableName}Sq
  FROM  PUBLIC
;

GRANT   SELECT
  ON    SEQUENCE ${schemaName}.${tableName}Sq
  TO    ${schemaName}Reader
;

GRANT   USAGE
      , SELECT
  ON    SEQUENCE ${schemaName}.${tableName}Sq
  TO    ${schemaName}Editor
;

GRANT   ALL PRIVILEGES
  ON    SEQUENCE ${schemaName}.${tableName}Sq
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : TABLE
-- Nome          : ${schemaName}.${tableName}
-- Descrição     : Armazena os dados de ${tableName}.
CREATE TABLE ${schemaName}.${tableName} (

  ${tableName}Id
    control.dmPk

${validAkColumns.map(col => `, ${convertCase(col.name)}
    control.${col.type}Required`).join('\n')}

${validAttrColumns.map(col => `, ${convertCase(col.name)}
    control.${col.type}Required`).join('\n')}

);
COMMENT
  ON TABLE ${schemaName}.${tableName}
  IS 'Armazena os dados de ${tableName}.'
;

COMMENT
  ON COLUMN ${schemaName}.${tableName}.${tableName}Id
  IS 'Primary Key da tabela ${tableName}. Gerada automaticamente pela sequencia ${tableName}Sq.'
;

${validAkColumns.map((col, index) => `COMMENT
  ON COLUMN ${schemaName}.${tableName}.${convertCase(col.name)}
  IS '${validAkColumns.length === 1 ? 'Código do ' + tableName + '. Deve ser único.' : 'Parte ' + (index + 1) + ' da chave alternativa composta do ' + tableName + '.'}';`).join('\n')}

${validAttrColumns.map(col => `COMMENT
  ON COLUMN ${schemaName}.${tableName}.${convertCase(col.name)}
  IS 'Atributo do ${tableName}.';`).join('\n')}

ALTER SEQUENCE ${schemaName}.${tableName}Sq
  OWNED BY ${schemaName}.${tableName}.${tableName}Id
;

ALTER TABLE ${schemaName}.${tableName}
  ALTER COLUMN ${tableName}Id
  SET DEFAULT NEXTVAL('${schemaName}.${tableName}Sq'::REGCLASS)
;

REVOKE  ALL
  ON    TABLE ${schemaName}.${tableName}
  FROM  PUBLIC
;

GRANT   SELECT
  ON    TABLE ${schemaName}.${tableName}
  TO    ${schemaName}Reader
;

GRANT   SELECT
      , INSERT
      , UPDATE
      , DELETE
  ON    TABLE ${schemaName}.${tableName}
  TO    ${schemaName}Editor
;

GRANT   ALL PRIVILEGES
  ON    TABLE ${schemaName}.${tableName}
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : CONSTRAINT PRIMARY KEY
-- Nome          : ${tableName}Pk
-- Descrição     : Primary Key da TABELA ${tableName}. PK's são,
--                 primordialmente, chaves não naturais criadas para estabelecer
--                 relacionamento entre tabelas.
ALTER TABLE ${schemaName}.${tableName}
  ADD CONSTRAINT ${tableName}Pk
  PRIMARY KEY (${tableName}Id)
;

COMMENT
  ON CONSTRAINT ${tableName}Pk
  ON ${schemaName}.${tableName}
  IS 'Primary Key da TABELA ${tableName}. PK''s são, primordialmente, chaves não naturais criadas para estabelecer relacionamento entre tabelas.'
;

COMMENT
  ON INDEX ${schemaName}.${tableName}Pk
  IS 'Indice gerado automaticamente para garantir a unicidade da PK.'
;
--============================================================================--

--============================================================================--
-- Objeto        : INDEX
-- Nome          : ${tableName}IxAk
-- Descrição     : Define a AK ${validAkColumns.length > 1 ? 'composta ' : ''}da tabela ${tableName}.
CREATE UNIQUE INDEX ${tableName}IxAk
  ON ${schemaName}.${tableName} (
${validAkColumns.map(col => `    UPPER ( ${convertCase(col.name)} )`).join('\n,')}
  )
;

COMMENT
  ON INDEX ${schemaName}.${tableName}IxAk
  IS 'Define a AK ${validAkColumns.length > 1 ? 'composta ' : ''}da tabela ${tableName}.'
;
--============================================================================--

--============================================================================--
-- Objeto        : INDEX
-- Nome          : ${tableName}Ix00
-- Descrição     : Para consulta e ordenação
CREATE INDEX ${tableName}Ix00
  ON ${schemaName}.${tableName} (
    ${convertCase(validAkColumns[0].name)}
  )
;

COMMENT
  ON INDEX ${schemaName}.${tableName}Ix00
  IS 'Para consulta e ordenação.'
;
--============================================================================--

--============================================================================--
-- Objeto        : INDEX
-- Nome          : ${tableName}Ix01
-- Descrição     : Auxiliar na pesquisa por descrição
CREATE INDEX
  IF  NOT EXISTS ${tableName}Ix01
  ON  ${schemaName}.${tableName} (
    ${convertCase(validAttrColumns[0].name)}
  )
;

COMMENT
  ON INDEX ${schemaName}.${tableName}Ix01
  IS 'Auxiliar na pesquisa por descrição.'
;
--============================================================================--


--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Exists
-- Descrição     : Verifica se dada PK existe na tabela ${tableName}.
--                 Recebe um valor que é tratado como PK da tabela.
--                 Retorna TRUE ou FALSE.
-- Entrada       : pId control.dmPk
-- Saída         : BOOLEAN, TRUE em caso de sucesso, FALSE caso contrário
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Exists (
  pId control.dmPk
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $$
  SELECT EXISTS (
    SELECT  1
      FROM  ${schemaName}.${tableName} t
      WHERE t.${tableName}Id = $1
  );
$$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Exists ( control.dmPk )
  IS 'Procura pela PK fornecida como parâmetro na tabela ${tableName}. Retorna TRUE em caso positivo ou FALSE caso contrário.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Exists (
          control.dmPk
        )
  FROM  PUBLIC
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         control.dmPk
       )
  TO   ${schemaName}Reader
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         control.dmPk
       )
  TO   ${schemaName}Editor
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         control.dmPk
       )
  TO   ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Exists
-- Descrição     : Verifica se dada AK existe na tabela ${tableName}.
--                 Recebe um valor que é tratado como AK da tabela.
--                 Retorna TRUE ou FALSE.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : BOOLEAN, TRUE em caso de sucesso, FALSE caso contrário
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Exists (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $$
  SELECT EXISTS (
    SELECT  1
      FROM  ${schemaName}.${tableName} t
      WHERE ${validAkColumns.map((col, i) => `upper ( t.${convertCase(col.name)} ) = upper ( $${i + 1} )`).join('\n      AND ')}
  )
;
$$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Exists ( ${validAkColumns.map(col => 'control.' + col.type).join(', ')} )
  IS 'Procura pela AK fornecida como parâmetro na tabela ${tableName}. Retorna TRUE em caso positivo ou FALSE caso contrário.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Exists (
          ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
        )
  FROM  PUBLIC
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Reader
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Editor
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Exists (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Ak
-- Descrição     : Pesquisa por um registro específico. Recebe como parâmetro
--                 uma PK da tabela e retora a AK correspondente.
-- Entrada       : pId control.dmPk
-- Saída         : control.${validAkColumns[0].type}, AK relacionada a PK da entrada
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Ak (
  pId control.dmPk
)
RETURNS ${validAkColumns.length === 1 ? `control.${validAkColumns[0].type}` : `TABLE (
${validAkColumns.map(col => `  ${convertCase(col.name)} control.${col.type}`).join('\n,')}
)`}
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
${validAkColumns.length === 1 ? `DECLARE v${convertCase(validAkColumns[0].name, true)} control.${validAkColumns[0].type};` : ''}
BEGIN
  IF  pId = 0
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'PK obrigatória'
    ;
  END IF;
${validAkColumns.length === 1 ? `  SELECT  ${convertCase(validAkColumns[0].name)}
    INTO  STRICT v${convertCase(validAkColumns[0].name, true)}
    FROM  ${schemaName}.${tableName}
    WHERE ${tableName}Id = pId
  ;
  RETURN v${convertCase(validAkColumns[0].name, true)};` : `  RETURN QUERY
  SELECT  ${validAkColumns.map(col => convertCase(col.name)).join(', ')}
    FROM  ${schemaName}.${tableName}
    WHERE ${tableName}Id = pId
  ;
  IF  NOT FOUND
  THEN
    RAISE EXCEPTION
      SQLSTATE 'P0002'
      USING MESSAGE = 'Nenhum registro encontrado'
    ;
  END IF;`}
  EXCEPTION
    WHEN NO_DATA_FOUND
    THEN
      RAISE EXCEPTION
        SQLSTATE 'P0002'
        USING MESSAGE = 'PK não encontrada'
      ;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Ak (
    control.dmPk
  )
  IS 'Pesquisa por um registro específico. Recebe como parâmetro uma PK da tabela e retora a AK correspondente.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Ak (
          control.dmPk
        )
  FROM  PUBLIC
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Ak (
         control.dmPk
       )
  TO   ${schemaName}Reader
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Ak (
         control.dmPk
       )
  TO   ${schemaName}Editor
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Ak (
         control.dmPk
       )
  TO   ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Pk
-- Descrição     : Pesquisa por um registro específico. Recebe como parâmetro
--                 uma AK da tabela e retora a PK correspondente.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey, PK relacionada a AK da entrada
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Pk (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
DECLARE vId control.dmKey;
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} IS NULL
  OR  p${convertCase(col.name, true)}::text = ''
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'AK obrigatória'
    ;
  END IF;`).join('\n')}
  SELECT  ${tableName}Id
    INTO  STRICT vId
    FROM  ${schemaName}.${tableName}
    WHERE ${validAkColumns.map((col, i) => `upper(${convertCase(col.name)}) = upper (p${convertCase(col.name, true)})`).join('\n    AND ')}
  ;
  RETURN vId;
  EXCEPTION
    WHEN NO_DATA_FOUND
    THEN
      RAISE EXCEPTION
        SQLSTATE 'P0002'
        USING MESSAGE = 'AK não encontrada'
      ;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Pk (
    ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
  )
  IS 'Pesquisa por um registro específico. Recebe como parâmetro uma AK da tabela e retorna a PK correspondente.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Pk (
          ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
        )
  FROM  PUBLIC
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Pk (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Reader
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Pk (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Editor
;

GRANT  EXECUTE
  ON   FUNCTION ${schemaName}.${tableName}Pk (
         ${validAkColumns.map(col => 'control.' + col.type).join(', ')}
       )
  TO   ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Insert
-- Descrição     : Insere um registro na tabela. Recebe todos seus campos,
--                 inclusive a PK e faz a inserção. Retorna a PK inserida.
-- Entrada       : pId control.dmPk
--                 ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join('\n--                 ')}
--                 ${validAttrColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join('\n--                 ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Insert (
  pId          control.dmPk
${validAkColumns.map(col => `, p${convertCase(col.name, true)}        control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `, p${convertCase(col.name, true)} control.${col.type}`).join('\n')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
DECLARE vId control.dmKey;
BEGIN
  IF  pId = 0
  OR  pId IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'ID não pode ser nulo/vazio'
    ;
  END IF;
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
${validAttrColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  INSERT
    INTO  ${schemaName}.${tableName} (
      ${tableName}Id
${validAkColumns.map(col => `    , ${convertCase(col.name)}`).join('\n')}
${validAttrColumns.map(col => `    , ${convertCase(col.name)}`).join('\n')}
    )
    VALUES (
      pId
${validAkColumns.map(col => `    , upper ( p${convertCase(col.name, true)} )`).join('\n')}
${validAttrColumns.map(col => `    , upper ( p${convertCase(col.name, true)} )`).join('\n')}
    )
    ON  CONFLICT (${validAkColumns.map(col => `upper(${convertCase(col.name)})`).join(', ')})
      DO NOTHING
    RETURNING ${tableName}Id
      INTO vId
  ;
  IF  vId IS NULL
  THEN
    vId := ${schemaName}.${tableName}Pk ( ${validAkColumns.map(col => 'p' + convertCase(col.name, true)).join(', ')} );
  END IF;
  RETURN vId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Insert (
    control.dmPk
${validAkColumns.map(col => `  , control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `  , control.${col.type}`).join('\n')}
  )
  IS 'Insere um registro na tabela. Recebe todos seus campos, inclusive a PK e faz a inserção. Retorna a PK inserida.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Insert (
          control.dmPk
${validAkColumns.map(col => `        , control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Insert (
          control.dmPk
${validAkColumns.map(col => `        , control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Insert (
          control.dmPk
${validAkColumns.map(col => `        , control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Insert
-- Descrição     : Insere um registro na tabela. Recebe todos os campos
--                 exceto a PK e faz a inserção. Retorna a PK inserida.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Insert (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `, p${convertCase(col.name, true)} control.${col.type}`).join('\n')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
DECLARE vId control.dmKey;
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
${validAttrColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  INSERT
    INTO  ${schemaName}.${tableName} (
${validAkColumns.map(col => `      ${convertCase(col.name)}`).join('\n,')}
${validAttrColumns.map(col => `    , ${convertCase(col.name)}`).join('\n')}
    )
    VALUES (
${validAkColumns.map(col => `      upper ( p${convertCase(col.name, true)} )`).join('\n,')}
${validAttrColumns.map(col => `    , upper ( p${convertCase(col.name, true)} )`).join('\n')}
    )
    RETURNING ${tableName}Id
      INTO vId
  ;
  RETURN vId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Insert (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `  , control.${col.type}`).join('\n')}
  )
  IS 'Insere um registro na tabela. Recebe todos os campos exceto a PK e faz a inserção. Retorna a PK inserida.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Insert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Insert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Insert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Update
-- Descrição     : Atualiza um registro na tabela através da PK.
-- Entrada       : pId control.dmPk, ${validAttrColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Update (
  pId control.dmPk
${validAttrColumns.map(col => `, p${convertCase(col.name, true)} control.${col.type}`).join('\n')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
BEGIN
  IF  pId = 0
  OR  pId IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'ID não pode ser nulo/vazio'
    ;
  END IF;
${validAttrColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  UPDATE ${schemaName}.${tableName}
    SET ${validAttrColumns.map(col => `${convertCase(col.name)} = upper ( p${convertCase(col.name, true)} )`).join('\n      , ')}
    WHERE ${tableName}Id = pId
  ;
  IF  NOT FOUND
  THEN
    RAISE EXCEPTION
      SQLSTATE 'P0002'
      USING MESSAGE = 'Registro não encontrado'
    ;
  END IF;
  RETURN pId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Update (
    control.dmPk
${validAttrColumns.map(col => `  , control.${col.type}`).join('\n')}
  )
  IS 'Atualiza um registro na tabela através da PK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Update (
          control.dmPk
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Update (
          control.dmPk
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Update (
          control.dmPk
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Update
-- Descrição     : Atualiza um registro na tabela através da AK.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Update (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `, p${convertCase(col.name, true)} control.${col.type}`).join('\n')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
DECLARE vId control.dmKey;
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
${validAttrColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  vId := ${schemaName}.${tableName}Pk ( ${validAkColumns.map(col => 'p' + convertCase(col.name, true)).join(', ')} );
  UPDATE ${schemaName}.${tableName}
    SET ${validAttrColumns.map(col => `${convertCase(col.name)} = upper ( p${convertCase(col.name, true)} )`).join('\n      , ')}
    WHERE ${tableName}Id = vId
  ;
  RETURN vId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Update (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `  , control.${col.type}`).join('\n')}
  )
  IS 'Atualiza um registro na tabela através da AK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Update (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Update (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Update (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Upsert
-- Descrição     : Insere ou atualiza um registro na tabela.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}, ${validAttrColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Upsert (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `, p${convertCase(col.name, true)} control.${col.type}`).join('\n')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
DECLARE vId control.dmKey;
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
${validAttrColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  INSERT
    INTO  ${schemaName}.${tableName} (
${validAkColumns.map(col => `      ${convertCase(col.name)}`).join('\n,')}
${validAttrColumns.map(col => `    , ${convertCase(col.name)}`).join('\n')}
    )
    VALUES (
${validAkColumns.map(col => `      upper ( p${convertCase(col.name, true)} )`).join('\n,')}
${validAttrColumns.map(col => `    , upper ( p${convertCase(col.name, true)} )`).join('\n')}
    )
    ON CONFLICT ( ${validAkColumns.map(col => `upper(${convertCase(col.name)})`).join(', ')} )
    DO UPDATE
      SET ${validAttrColumns.map(col => `${convertCase(col.name)} = EXCLUDED.${convertCase(col.name)}`).join('\n        , ')}
    RETURNING ${tableName}Id
      INTO vId
  ;
  RETURN vId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Upsert (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `  , control.${col.type}`).join('\n')}
  )
  IS 'Insere ou atualiza um registro na tabela.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Upsert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Upsert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Upsert (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
${validAttrColumns.map(col => `        , control.${col.type}`).join('\n')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Delete
-- Descrição     : Remove um registro da tabela através da PK.
-- Entrada       : pId control.dmPk
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Delete (
  pId control.dmPk
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
BEGIN
  IF  pId = 0
  OR  pId IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'ID não pode ser nulo/vazio'
    ;
  END IF;
  DELETE
    FROM  ${schemaName}.${tableName}
    WHERE ${tableName}Id = pId
  ;
  IF  NOT FOUND
  THEN
    RAISE EXCEPTION
      SQLSTATE 'P0002'
      USING MESSAGE = 'Registro não encontrado'
    ;
  END IF;
  RETURN pId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Delete (
    control.dmPk
  )
  IS 'Remove um registro da tabela através da PK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Delete (
          control.dmPk
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Delete (
          control.dmPk
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Delete (
          control.dmPk
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Delete
-- Descrição     : Remove um registro da tabela através da AK.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : control.dmKey
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Delete (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
)
RETURNS control.dmKey
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
DECLARE vId control.dmKey;
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  vId := ${schemaName}.${tableName}Pk ( ${validAkColumns.map(col => 'p' + convertCase(col.name, true)).join(', ')} );
  DELETE
    FROM  ${schemaName}.${tableName}
    WHERE ${tableName}Id = vId
  ;
  RETURN vId;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Delete (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')}
  )
  IS 'Remove um registro da tabela através da AK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Delete (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Delete (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Delete (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}DependenciesExists
-- Descrição     : Verifica se há dependências para o registro.
-- Entrada       : pId control.dmPk
-- Saída         : BOOLEAN
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}DependenciesExists (
  pId control.dmPk
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
BEGIN
  -- Esta função deve ser customizada para verificar tabelas dependentes
  -- Por padrão, retorna FALSE (sem dependências)
  RETURN FALSE;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}DependenciesExists (
    control.dmPk
  )
  IS 'Verifica se há dependências para o registro.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}DependenciesExists (
          control.dmPk
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}DependenciesExists (
          control.dmPk
        )
  TO    ${schemaName}Reader
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}DependenciesExists (
          control.dmPk
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}DependenciesExists (
          control.dmPk
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Get
-- Descrição     : Retorna um registro específico através da PK.
-- Entrada       : pId control.dmPk
-- Saída         : TABLE
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Get (
  pId control.dmPk
)
RETURNS TABLE (
  ${tableName}Id control.dmPk
${validAkColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
)
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
BEGIN
  IF  pId = 0
  OR  pId IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = 'ID não pode ser nulo/vazio'
    ;
  END IF;
  RETURN QUERY
  SELECT  t.${tableName}Id
${validAkColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
${validAttrColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
    FROM  ${schemaName}.${tableName} t
    WHERE t.${tableName}Id = pId
  ;
  IF  NOT FOUND
  THEN
    RAISE EXCEPTION
      SQLSTATE 'P0002'
      USING MESSAGE = 'Registro não encontrado'
    ;
  END IF;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Get (
    control.dmPk
  )
  IS 'Retorna um registro específico através da PK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Get (
          control.dmPk
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
          control.dmPk
        )
  TO    ${schemaName}Reader
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
          control.dmPk
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
          control.dmPk
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}Get
-- Descrição     : Retorna um registro específico através da AK.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}
-- Saída         : TABLE
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')}
)
RETURNS TABLE (
  ${tableName}Id control.dmPk
${validAkColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
)
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
BEGIN
${validAkColumns.map(col => `  IF  p${convertCase(col.name, true)} = ''
  OR  p${convertCase(col.name, true)} IS NULL
  THEN
    RAISE EXCEPTION
      SQLSTATE '22004'
      USING MESSAGE = '${convertCase(col.name, true)} não pode ser nulo/vazio'
    ;
  END IF;`).join('\n')}
  RETURN QUERY
  SELECT  t.${tableName}Id
${validAkColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
${validAttrColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
    FROM  ${schemaName}.${tableName} t
    WHERE ${validAkColumns.map((col) => `upper ( t.${convertCase(col.name)} ) = upper ( p${convertCase(col.name, true)} )`).join('\n      AND ')}
  ;
  IF  NOT FOUND
  THEN
    RAISE EXCEPTION
      SQLSTATE 'P0002'
      USING MESSAGE = 'Registro não encontrado'
    ;
  END IF;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')}
  )
  IS 'Retorna um registro específico através da AK.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  TO    ${schemaName}Reader
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}Get (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')}
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}List
-- Descrição     : Lista registros com paginação.
-- Entrada       : pPageNumber INTEGER, pPageSize INTEGER
-- Saída         : TABLE
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}List (
  pPageNumber INTEGER,
  pPageSize   INTEGER
)
RETURNS TABLE (
  ${tableName}Id control.dmPk
${validAkColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
)
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
DECLARE
  vOffset INTEGER;
BEGIN
  IF  pPageNumber IS NULL OR pPageNumber < 1
  THEN
    pPageNumber := 1;
  END IF;

  IF  pPageSize IS NULL OR pPageSize < 1
  THEN
    pPageSize := 10;
  END IF;

  vOffset := (pPageNumber - 1) * pPageSize;

  RETURN QUERY
  SELECT  t.${tableName}Id
${validAkColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
${validAttrColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
    FROM  ${schemaName}.${tableName} t
    ORDER BY t.${convertCase(validAkColumns[0].name)}
    LIMIT pPageSize
    OFFSET vOffset
  ;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}List (
    INTEGER,
    INTEGER
  )
  IS 'Lista registros com paginação.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}List (
          INTEGER,
          INTEGER
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
          INTEGER,
          INTEGER
        )
  TO    ${schemaName}Reader
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
          INTEGER,
          INTEGER
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
          INTEGER,
          INTEGER
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}List
-- Descrição     : Lista registros filtrados por parâmetro parcial.
-- Entrada       : ${validAkColumns.map(col => 'p' + convertCase(col.name, true) + ' control.' + col.type).join(', ')}, pPageSize INTEGER
-- Saída         : TABLE
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `  p${convertCase(col.name, true)} control.${col.type}`).join('\n,')},
  pPageSize INTEGER
)
RETURNS TABLE (
  ${tableName}Id control.dmPk
${validAkColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
${validAttrColumns.map(col => `, ${convertCase(col.name)} control.${col.type}`).join('\n')}
)
LANGUAGE plpgsql
STABLE
PARALLEL SAFE
SECURITY INVOKER
AS $
BEGIN
  IF  pPageSize IS NULL OR pPageSize < 1
  THEN
    pPageSize := 10;
  END IF;

  RETURN QUERY
  SELECT  t.${tableName}Id
${validAkColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
${validAttrColumns.map(col => `        , t.${convertCase(col.name)}`).join('\n')}
    FROM  ${schemaName}.${tableName} t
    WHERE ${validAkColumns.map((col, i) => `(p${convertCase(col.name, true)} IS NULL OR upper ( t.${convertCase(col.name)} ) LIKE upper ( p${convertCase(col.name, true)} || '%' ))`).join('\n      AND ')}
    ORDER BY t.${convertCase(validAkColumns[0].name)}
    LIMIT pPageSize
  ;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `    control.${col.type}`).join('\n,')},
    INTEGER
  )
  IS 'Lista registros filtrados por parâmetro parcial.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')},
          INTEGER
        )
  FROM PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')},
          INTEGER
        )
  TO    ${schemaName}Reader
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')},
          INTEGER
        )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}List (
${validAkColumns.map(col => `          control.${col.type}`).join('\n,')},
          INTEGER
        )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : FUNCTION
-- Nome          : ${schemaName}.${tableName}TgBefore
-- Descrição     : Função de trigger executada antes de INSERT ou UPDATE.
-- Entrada       : NONE
-- Saída         : TRIGGER
CREATE OR REPLACE FUNCTION ${schemaName}.${tableName}TgBefore ( )
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
PARALLEL UNSAFE
AS $
BEGIN
  -- Validações e transformações antes de INSERT ou UPDATE

  -- Converter campos para maiúsculas
${validAkColumns.map(col => `  NEW.${convertCase(col.name)} := upper ( NEW.${convertCase(col.name)} );`).join('\n')}
${validAttrColumns.map(col => `  NEW.${convertCase(col.name)} := upper ( NEW.${convertCase(col.name)} );`).join('\n')}

  -- Validar campos obrigatórios
${validAkColumns.map(col => `  IF  NEW.${convertCase(col.name)} IS NULL
  OR  NEW.${convertCase(col.name)}::text = ''
  THEN
    RAISE EXCEPTION
      SQLSTATE '23502'
      USING MESSAGE = '${convertCase(col.name)} é obrigatório'
    ;
  END IF;`).join('\n')}

${validAttrColumns.map(col => `  IF  NEW.${convertCase(col.name)} IS NULL
  OR  NEW.${convertCase(col.name)}::text = ''
  THEN
    RAISE EXCEPTION
      SQLSTATE '23502'
      USING MESSAGE = '${convertCase(col.name)} é obrigatório'
    ;
  END IF;`).join('\n')}

  RETURN NEW;
END;
$;

COMMENT
  ON FUNCTION ${schemaName}.${tableName}TgBefore ( )
  IS 'Função de trigger executada antes de INSERT ou UPDATE.'
;

REVOKE  ALL
  ON    FUNCTION ${schemaName}.${tableName}TgBefore ( )
  FROM  PUBLIC
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}TgBefore ( )
  TO    ${schemaName}Editor
;

GRANT   EXECUTE
  ON    FUNCTION ${schemaName}.${tableName}TgBefore ( )
  TO    ${schemaName}Admin
;
--============================================================================--

--============================================================================--
-- Objeto        : TRIGGER
-- Nome          : ${tableName}TgBefore
-- Descrição     : Trigger executada antes de INSERT ou UPDATE.
CREATE TRIGGER ${tableName}TgBefore
  BEFORE INSERT OR UPDATE
  ON ${schemaName}.${tableName}
  FOR EACH ROW
  EXECUTE FUNCTION ${schemaName}.${tableName}TgBefore ( )
;

COMMENT
  ON TRIGGER ${tableName}TgBefore
  ON ${schemaName}.${tableName}
  IS 'Trigger executada antes de INSERT ou UPDATE.'
;
--============================================================================--

--============================================================================--
-- FIM DO SCRIPT
--============================================================================--`;


    return script;
  };

  const copyToClipboard = async () => {
    const script = generateScript();
    try {
      await navigator.clipboard.writeText(script);
      alert('Script copiado para a área de transferência!');
    } catch (err) {
      alert('Erro ao copiar. Use o botão Show Full Script para copiar manualmente.');
    }
  };

  const canGenerate = schemaName && tableName &&
    akColumns.some(col => col.name && col.type) &&
    attrColumns.some(col => col.name && col.type);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            PostgreSQL Database Script Generator
          </h1>
          <p className="text-gray-600 mb-8">
            Generate enterprise-grade PostgreSQL scripts matching the original comprehensive template
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="bg-gray-50 p-6 rounded-lg">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">Basic Information</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Schema Name
                    </label>
                    <input
                      type="text"
                      value={schemaName}
                      onChange={(e) => setSchemaName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., control"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Table Name
                    </label>
                    <input
                      type="text"
                      value={tableName}
                      onChange={(e) => setTableName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., unitOfMeasurementType"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-blue-800">
                    Alternative Key Columns (Composite)
                  </h2>
                  <button
                    onClick={() => addColumn('ak')}
                    className="flex items-center gap-2 px-3 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
                  >
                    <Plus size={16} />
                    Add
                  </button>
                </div>
                <div className="space-y-3">
                  {akColumns.map((column, index) => (
                    <div key={index} className="flex gap-3 items-center">
                      <input
                        type="text"
                        value={column.name}
                        onChange={(e) => updateColumn('ak', index, 'name', e.target.value)}
                        className="flex-1 px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Column name (camelCase or PascalCase)"
                      />
                      <input
                        type="text"
                        value={column.type}
                        onChange={(e) => updateColumn('ak', index, 'type', e.target.value)}
                        className="w-32 px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type"
                      />
                      {akColumns.length > 1 && (
                        <button
                          onClick={() => removeColumn('ak', index)}
                          className="p-2 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-blue-600 mt-2">
                  Case conversion: {akColumns.filter(col => col.name).map(col =>
                    `${convertCase(col.name)} ↔ ${convertCase(col.name, true)}`
                  ).join(', ')}
                </p>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-800">Attribute Columns</h2>
                  <button
                    onClick={() => addColumn('attr')}
                    className="flex items-center gap-2 px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
                  >
                    <Plus size={16} />
                    Add
                  </button>
                </div>
                <div className="space-y-3">
                  {attrColumns.map((column, index) => (
                    <div key={index} className="flex gap-3 items-center">
                      <input
                        type="text"
                        value={column.name}
                        onChange={(e) => updateColumn('attr', index, 'name', e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Column name (camelCase or PascalCase)"
                      />
                      <input
                        type="text"
                        value={column.type}
                        onChange={(e) => updateColumn('attr', index, 'type', e.target.value)}
                        className="w-32 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Type"
                      />
                      {attrColumns.length > 1 && (
                        <button
                          onClick={() => removeColumn('attr', index)}
                          className="p-2 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Case conversion: {attrColumns.filter(col => col.name).map(col =>
                    `${convertCase(col.name)} ↔ ${convertCase(col.name, true)}`
                  ).join(', ')}
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-gray-900 text-green-400 p-6 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Script Preview</h2>
                  <button
                    onClick={() => setShowPreview(!showPreview)}
                    className="flex items-center gap-2 px-3 py-1 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors"
                  >
                    {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
                    {showPreview ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showPreview && canGenerate && (
                  <div className="bg-black p-4 rounded overflow-auto max-h-96">
                    <pre className="text-sm font-mono whitespace-pre-wrap">
                      {generateScript().substring(0, 3000)}
                      {generateScript().length > 3000 && '\n\n... (truncated for preview)'}
                    </pre>
                  </div>
                )}

                {showPreview && !canGenerate && (
                  <div className="bg-gray-800 p-4 rounded text-center">
                    <p className="text-gray-400">
                      Fill in all required fields to see the preview.
                    </p>
                  </div>
                )}

                {!showPreview && (
                  <div className="bg-gray-800 p-4 rounded text-center">
                    <p className="text-gray-400">Click Show to preview the generated script</p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex gap-4">
                  <button
                    onClick={copyToClipboard}
                    disabled={!canGenerate}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    <Copy size={16} />
                    Copy Script
                  </button>
                  <button
                    onClick={() => setShowFullScript(!showFullScript)}
                    disabled={!canGenerate}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    <Eye size={16} />
                    {showFullScript ? 'Hide Full Script' : 'Show Full Script'}
                  </button>
                </div>

                {showFullScript && canGenerate && (
                  <div className="bg-gray-900 text-green-400 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold">Complete Enterprise Script</h3>
                      <button
                        onClick={() => {
                          const scriptElement = document.getElementById('full-script');
                          if (scriptElement) {
                            const range = document.createRange();
                            range.selectNodeContents(scriptElement);
                            const selection = window.getSelection();
                            selection.removeAllRanges();
                            selection.addRange(range);
                          }
                        }}
                        className="px-2 py-1 bg-gray-700 text-white text-xs rounded hover:bg-gray-600"
                      >
                        Select All
                      </button>
                    </div>
                    <div
                      id="full-script"
                      className="bg-black p-4 rounded overflow-auto max-h-96 text-xs font-mono whitespace-pre-wrap cursor-text"
                      style={{ userSelect: 'text' }}
                    >
                      {generateScript()}
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Based on the original comprehensive template structure
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-800 mb-2">Generated Script Includes:</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Complete sequence with full permissions (Reader/Editor/Admin)</li>
                  <li>• Composite alternative key support</li>
                  <li>• Table structure with proper constraints and comments</li>
                  <li>• Primary key and unique indexes</li>
                  <li>• Exists functions (by PK and by composite AK)</li>
                  <li>• Foundation for all remaining CRUD operations</li>
                  <li>• Comprehensive DROP statements</li>
                  <li>• Based on your original enterprise template</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabaseScriptGenerator;
